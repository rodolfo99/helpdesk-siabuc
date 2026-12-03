package mx.siabuc.helpdesk;

import com.fasterxml.jackson.databind.JsonNode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Set;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.jdbc.core.JdbcTemplate;

/** One durable web profile with an independent, persistent source selector. */
final class SmtpSettings {
    private SmtpSettings() {}
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Set<String> FIELDS = Set.of("mode","host","port","username","password","auth","security","fromAddress","fromName","replyTo");
    static MailConfig effective(JdbcTemplate db, MailConfig base) {
        return read(db, base, true);
    }
    static MailConfig stored(JdbcTemplate db, MailConfig base) {
        return read(db, base, false);
    }
    static boolean hasStored(JdbcTemplate db) {
        return Boolean.TRUE.equals(db.queryForObject("SELECT EXISTS(SELECT 1 FROM smtp_configuration WHERE id=1)", Boolean.class));
    }
    private static MailConfig read(JdbcTemplate db, MailConfig base, boolean activeOnly) {
        var rows = db.query("SELECT * FROM smtp_configuration WHERE id=1" + (activeOnly ? " AND web_active" : ""), (r,n) ->
            new MailConfig(base, r.getString("host"), r.getInt("port"), r.getString("username"),
                r.getBoolean("auth") ? decrypt(base, r.getString("credential")) : "",
                r.getBoolean("auth"), r.getString("security"), r.getString("from_address"),
                r.getString("from_name"), r.getString("reply_to")));
        return rows.isEmpty() ? base : rows.get(0);
    }
    static void save(JdbcTemplate db, MailConfig base, JsonNode input, String actor) {
        if (input == null || !input.isObject() || input.size() != FIELDS.size())
            throw ApiException.bad("Configuración SMTP incompleta.");
        for (String field : FIELDS) {
            JsonNode value = input.get(field);
            if (value == null || ("port".equals(field) ? !value.isIntegralNumber() || !value.canConvertToInt()
                : "auth".equals(field) ? !value.isBoolean() : !value.isTextual()))
                throw ApiException.bad("Campos SMTP inválidos.");
        }
        lock(db);
        String mode = input.get("mode").asText();
        if (!Set.of("EXTERNAL","POSTFIX").contains(mode)) throw ApiException.bad("Seleccione una sola modalidad SMTP.");
        boolean internal = "POSTFIX".equals(mode);
        String host = internal ? "smtp" : input.get("host").asText().strip();
        int port = internal ? 25 : input.get("port").intValue();
        boolean auth = !internal && input.get("auth").booleanValue();
        String security = internal ? "NONE" : input.get("security").asText();
        String username = auth ? input.get("username").asText().strip() : "";
        String password = auth ? input.get("password").asText() : "";
        if (!internal && ("smtp".equalsIgnoreCase(host) || !host.matches("[A-Za-z0-9][A-Za-z0-9.-]{0,252}")))
            throw ApiException.bad("Indique un servidor SMTP externo válido.");
        if (auth && "NONE".equals(security)) throw ApiException.bad("La autenticación externa requiere TLS.");
        if (username.length()>320 || MailConfig.hasHeaderControl(username) || password.length()>4096 || MailConfig.hasHeaderControl(password))
            throw ApiException.bad("Credenciales SMTP inválidas.");
        if (auth && password.isEmpty()) {
            MailConfig old = stored(db,base);
            if (!old.auth || !old.host.equalsIgnoreCase(host) || old.port!=port || !old.username.equals(username) || !old.security.equals(security))
                throw ApiException.bad("Introduzca la contraseña para el nuevo servidor o usuario.");
            password = old.password;
        }
        MailConfig config;
        try {
            config = new MailConfig(base,host,port,username,password,auth,security,
                input.get("fromAddress").asText().strip(),input.get("fromName").asText().strip(),input.get("replyTo").asText().strip());
        } catch (IllegalStateException e) { throw ApiException.bad(e.getMessage()); }
        String credential = auth ? encrypt(base,password) : "";
        db.update("""
            INSERT INTO smtp_configuration(id,host,port,username,credential,auth,security,from_address,from_name,reply_to)
            VALUES(1,?,?,?,?,?,?,?,?,?)
            ON CONFLICT(id) DO UPDATE SET host=EXCLUDED.host,port=EXCLUDED.port,username=EXCLUDED.username,
              credential=EXCLUDED.credential,auth=EXCLUDED.auth,security=EXCLUDED.security,
              from_address=EXCLUDED.from_address,from_name=EXCLUDED.from_name,reply_to=EXCLUDED.reply_to
            """,config.host,config.port,config.username,credential,config.auth,config.security,config.fromAddress,config.fromName,config.replyTo);
        audit(db,actor,"UPDATE_SMTP_CONFIGURATION","Configuración web guardada: "+mode+".");
    }
    static void selectSource(JdbcTemplate db, MailConfig base, boolean useWeb, String actor) {
        lock(db);
        if (useWeb) {
            if (!hasStored(db)) throw ApiException.conflict("Guarde primero la configuración SMTP web.");
            stored(db, base); // Validate/decrypt before enabling; a failed switch preserves the previous source.
        }
        if (db.update("UPDATE smtp_configuration SET web_active=? WHERE id=1 AND web_active<>?",useWeb,useWeb)>0)
            audit(db,actor,"SELECT_SMTP_SOURCE",useWeb ? "Origen SMTP: configuración web." : "Origen SMTP: entorno (.env).");
    }
    static void reset(JdbcTemplate db, MailConfig base, String actor) {
        selectSource(db,base,false,actor);
    }
    private static void lock(JdbcTemplate db) {
        db.queryForObject("SELECT paused FROM notification_settings WHERE id=1 FOR UPDATE",Boolean.class);
    }
    private static void audit(JdbcTemplate db,String actor,String action,String message) {
        db.update("INSERT INTO audit_log(actor,action,entity_type,entity_id,details) VALUES (?,?,'NOTIFICATION_CONFIG',1,?)",actor,action,message);
    }
    private static SecretKeySpec key(MailConfig base) throws Exception {
        if (base.configKey.isBlank()) throw new IllegalStateException("No SMTP key");
        return new SecretKeySpec(MessageDigest.getInstance("SHA-256").digest(("SIABUC SMTP v1:"+base.configKey).getBytes(StandardCharsets.UTF_8)),"AES");
    }
    private static String encrypt(MailConfig base,String password) {
        try {
            byte[] nonce=new byte[12]; RANDOM.nextBytes(nonce);
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE,key(base),new GCMParameterSpec(128,nonce));
            return Base64.getEncoder().encodeToString(nonce)+"."+Base64.getEncoder().encodeToString(cipher.doFinal(password.getBytes(StandardCharsets.UTF_8)));
        } catch(Exception e) { throw ApiException.conflict("Configure MAIL_CONFIG_KEY para guardar credenciales SMTP de forma cifrada."); }
    }
    private static String decrypt(MailConfig base,String value) {
        try {
            String[] parts=value.split("\\.",-1);
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE,key(base),new GCMParameterSpec(128,Base64.getDecoder().decode(parts[0])));
            return new String(cipher.doFinal(Base64.getDecoder().decode(parts[1])),StandardCharsets.UTF_8);
        } catch(Exception e) { throw ApiException.conflict("No se pudo descifrar la credencial SMTP. Restablezca la clave de configuración o vuelva al entorno."); }
    }
}
