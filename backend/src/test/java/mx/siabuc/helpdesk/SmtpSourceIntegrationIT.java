package mx.siabuc.helpdesk;

import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import static org.assertj.core.api.Assertions.assertThat;

class SmtpSourceIntegrationIT extends ApiIntegrationSupport {
    @Autowired JdbcTemplate db;
    @Autowired MailConfig mailConfig;

    @BeforeEach @AfterEach
    void cleanSmtpProfile() { db.update("DELETE FROM smtp_configuration WHERE id=1"); }

    @Test
    void switchingSourcePreservesSavedProfileAndDoesNotOverrideGlobalEnable() throws Exception {
        var original = success(admin.get("/notifications/config"));
        assertThat(original.path("source").asText()).isEqualTo("ENV");
        assertStatus(admin.put("/notifications/smtp/source", Map.of("useWeb", true)),409);
        var saved = success(admin.put("/notifications/smtp", Map.of(
            "mode","POSTFIX","host","", "port",25,"username","","password","","auth",false,
            "security","NONE","fromAddress","siabuc@example.test","fromName","SIABUC","replyTo","")));
        assertThat(saved.path("source").asText()).isEqualTo("ENV");
        assertThat(saved.path("webConfigured").asBoolean()).isTrue();
        var activated = success(admin.put("/notifications/smtp/source",Map.of("useWeb",true)));
        assertThat(activated.path("source").asText()).isEqualTo("WEB");
        assertThat(activated.path("host").asText()).isEqualTo("smtp");
        assertThat(activated.path("configuredEnabled").asBoolean()).isFalse();
        var restored = success(admin.put("/notifications/smtp/source",Map.of("useWeb",false)));
        assertThat(restored.path("host").asText()).isEqualTo(original.path("host").asText());
        assertThat(restored.path("webConfigured").asBoolean()).isTrue();
        var profile = success(admin.get("/notifications/smtp/web"));
        assertThat(profile.path("host").asText()).isEqualTo("smtp");
        assertThat(profile.has("password")).isFalse();
        assertThat(success(admin.put("/notifications/smtp/source",Map.of("useWeb",true))).path("host").asText()).isEqualTo("smtp");
    }

    @Test
    void sourceSelectorRequiresAdminCsrfAndStrictBoolean() throws Exception {
        assertStatus(admin.put("/notifications/smtp/source",Map.of("useWeb","true")),400);
        assertStatus(admin.put("/notifications/smtp/source",Map.of("useWeb",false,"extra",true)),400);
        assertStatus(admin.raw("PUT","/notifications/smtp/source",Map.of("useWeb",false),false),403);
        var client = institutionUser(institution(30,30));
        assertStatus(client.put("/notifications/smtp/source",Map.of("useWeb",false)),403);
        assertStatus(client.get("/notifications/smtp/web"),403);
    }

    @Test
    void externalCredentialsSurviveSourceSwitchAndEditingWhileEnvironmentIsActive() throws Exception {
        String password = "test-only-application-password";
        var input = new LinkedHashMap<String, Object>(Map.of(
            "mode", "EXTERNAL", "host", "smtp.example.test", "port", 587,
            "username", "soporte@example.test", "password", password, "auth", true,
            "security", "STARTTLS", "fromAddress", "soporte@example.test",
            "fromName", "SIABUC", "replyTo", ""));
        var saved = success(admin.put("/notifications/smtp", input));
        assertThat(saved.path("source").asText()).isEqualTo("ENV");
        assertThat(saved.toString()).doesNotContain(password, "\"password\"");
        String encrypted = db.queryForObject("SELECT credential FROM smtp_configuration WHERE id=1", String.class);
        assertThat(encrypted).isNotBlank().doesNotContain(password);

        success(admin.put("/notifications/smtp/source", Map.of("useWeb", true)));
        assertThat(SmtpSettings.effective(db, mailConfig).password).isEqualTo(password);
        success(admin.put("/notifications/smtp/source", Map.of("useWeb", false)));
        var profile = success(admin.get("/notifications/smtp/web"));
        assertThat(profile.path("host").asText()).isEqualTo("smtp.example.test");
        assertThat(profile.path("credentialConfigured").asBoolean()).isTrue();
        assertThat(profile.toString()).doesNotContain(password, encrypted, "\"password\"");

        input.put("password", "");
        input.put("fromName", "Soporte SIABUC");
        var edited = success(admin.put("/notifications/smtp", input));
        assertThat(edited.path("source").asText()).isEqualTo("ENV");
        var activated = success(admin.put("/notifications/smtp/source", Map.of("useWeb", true)));
        assertThat(activated.path("fromName").asText()).isEqualTo("Soporte SIABUC");
        assertThat(activated.path("credentialConfigured").asBoolean()).isTrue();
        assertThat(activated.path("configuredEnabled").asBoolean()).isFalse();
        assertThat(SmtpSettings.effective(db, mailConfig).password).isEqualTo(password);

        input.put("host", "another.example.test");
        assertStatus(admin.put("/notifications/smtp", input), 400);
        var unchanged = success(admin.get("/notifications/config"));
        assertThat(unchanged.path("source").asText()).isEqualTo("WEB");
        assertThat(unchanged.path("host").asText()).isEqualTo("smtp.example.test");
        assertThat(unchanged.toString()).doesNotContain(password, "\"password\"");
        assertThat(SmtpSettings.effective(db, mailConfig).password).isEqualTo(password);
    }
}
