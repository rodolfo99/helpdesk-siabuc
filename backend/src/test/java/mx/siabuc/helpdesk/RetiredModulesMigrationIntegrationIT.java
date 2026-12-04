package mx.siabuc.helpdesk;

import java.sql.Connection;
import java.util.List;
import java.util.LinkedHashMap;
import java.util.UUID;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import static org.assertj.core.api.Assertions.assertThat;

class RetiredModulesMigrationIntegrationIT extends ApiIntegrationSupport {
    @Autowired DataSource source;
    @Autowired JdbcTemplate db;

    @Test void upgradeStopsRetiredTasksAndPreservesHistoricalEvidenceAndBalances() throws Exception {
        String schema="retire_"+UUID.randomUUID().toString().replace("-","");
        db.execute("CREATE SCHEMA "+schema);
        try {
            Flyway.configure().dataSource(source).schemas(schema).defaultSchema(schema).target("31").load().migrate();
            try(Connection connection=source.getConnection()) {
                connection.setSchema(schema);
                try {
                    var f=new JdbcTemplate(new SingleConnectionDataSource(connection,true));
                    f.update("INSERT INTO institutions(id,name,email_allocated_minutes,email_used_minutes) VALUES (1,'Institución anterior',60,12)");
                    f.update("INSERT INTO app_users(id,username,display_name,password_hash,role) VALUES (1,'legacy','Anterior','unused','ADMIN')");
                    f.update("INSERT INTO support_cases(id,institution_id,title,description,channel,status,created_by) VALUES (1,1,'Caso anterior','Conservar','EMAIL','IN_PROGRESS',1)");
                    f.update("INSERT INTO case_entries(case_id,description,channel,minutes,created_by) VALUES (1,'Atención anterior','EMAIL',12,1)");
                    f.update("INSERT INTO support_licenses(id,institution_id,number,defaults_revision,initial_email_minutes,initial_remote_minutes,email_allocated_minutes,remote_allocated_minutes,email_used_minutes,created_by) VALUES (1,1,'LIC-ANTERIOR',0,60,0,60,0,12,1)");
                    f.update("INSERT INTO payments(id,request_id,institution_id,reference,amount,currency,paid_on,method,email_minutes,remote_minutes,notes,created_by) VALUES (1,?::uuid,1,'Anterior',100,'MXN',CURRENT_DATE,'CASH',60,0,'Conservar',1)",UUID.randomUUID().toString());
                    f.update("INSERT INTO payment_attachments(payment_id,uploaded_by,request_id,filename,content_type,size_bytes,sha256,file_bytes) VALUES (1,1,?::uuid,'evidencia.pdf','application/pdf',3,?,decode('010203','hex'))",UUID.randomUUID().toString(),"a".repeat(64));
                    f.update("INSERT INTO satisfaction_surveys(request_id,case_id,institution_id,institution_name,case_title,respondent_id,respondent_username,respondent_name,score,comment) VALUES (?::uuid,1,1,'Anterior','Caso anterior',1,'legacy','Anterior',5,'Conservar comentario')",UUID.randomUUID().toString());
                    f.update("INSERT INTO work_timers(id,case_id,admin_id,status,elapsed_millis,segment_started_at) VALUES (1,1,1,'RUNNING',1000,NOW()-INTERVAL '90 seconds')");
                    f.update("UPDATE backup_settings SET enabled=TRUE,destination_confirmed=TRUE WHERE id=1");
                    f.update("INSERT INTO backup_runs(id,kind,status,filename) VALUES (1,'MANUAL','RUNNING',NULL),(2,'MANUAL','SUCCEEDED','anterior.dump')");
                    f.update("INSERT INTO backup_attempts(run_id,attempt,status) VALUES (1,1,'RUNNING')");
                    f.update("INSERT INTO client_finance_access(institution_id,enabled,updated_by) VALUES (1,TRUE,1)");
                    f.update("INSERT INTO notification_outbox(event_key,payment_id,event_type,recipient_type,recipient,subject,body,status) VALUES (?::uuid,1,'CREATE_PAYMENT','INSTITUTION','legacy@example.test','Pago anterior','Conservar cuerpo','PENDING')",UUID.randomUUID().toString());
                } finally {connection.setSchema("public");}
            }
            var before=new LinkedHashMap<String,List<String>>();
            for(String table:List.of("institutions","support_licenses","support_cases","case_entries","payments","payment_attachments","satisfaction_surveys","statement_versions"))
                before.put(table,db.queryForList("SELECT row_to_json(t)::text FROM "+schema+"."+table+" t ORDER BY id",String.class));
            assertThat(Flyway.configure().dataSource(source).schemas(schema).defaultSchema(schema).target("32").load().migrate().migrationsExecuted).isEqualTo(1);
            for(var table:before.entrySet())
                assertThat(db.queryForList("SELECT row_to_json(t)::text FROM "+schema+"."+table.getKey()+" t ORDER BY id",String.class)).isEqualTo(table.getValue());
            assertThat(db.queryForObject("SELECT enabled FROM "+schema+".backup_settings WHERE id=1",Boolean.class)).isFalse();
            assertThat(db.queryForObject("SELECT enabled FROM "+schema+".installment_settings WHERE id=1",Boolean.class)).isFalse();
            assertThat(db.queryForObject("SELECT enabled FROM "+schema+".client_finance_access WHERE institution_id=1",Boolean.class)).isFalse();
            assertThat(db.queryForList("SELECT status FROM "+schema+".backup_runs ORDER BY id",String.class)).containsExactly("CANCELLED","SUCCEEDED");
            assertThat(db.queryForObject("SELECT filename FROM "+schema+".backup_runs WHERE id=2",String.class)).isEqualTo("anterior.dump");
            assertThat(db.queryForObject("SELECT status FROM "+schema+".backup_attempts",String.class)).isEqualTo("FAILED");
            assertThat(db.queryForObject("SELECT status FROM "+schema+".work_timers WHERE id=1",String.class)).isEqualTo("PAUSED");
            assertThat(db.queryForObject("SELECT elapsed_millis FROM "+schema+".work_timers WHERE id=1",Long.class)).isGreaterThanOrEqualTo(91000);
            assertThat(db.queryForObject("SELECT status FROM "+schema+".notification_outbox",String.class)).isEqualTo("SUPPRESSED");
            assertThat(db.queryForObject("SELECT body FROM "+schema+".notification_outbox",String.class)).isEqualTo("Conservar cuerpo");
            db.update("UPDATE "+schema+".institutions SET email_allocated_minutes=70 WHERE id=1");
            assertThat(db.queryForList("SELECT row_to_json(t)::text FROM "+schema+".statement_versions t ORDER BY id",String.class)).isEqualTo(before.get("statement_versions"));
        } finally {db.execute("DROP SCHEMA "+schema+" CASCADE");}
    }
}
