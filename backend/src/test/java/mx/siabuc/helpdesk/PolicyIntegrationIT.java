package mx.siabuc.helpdesk;

import com.fasterxml.jackson.databind.JsonNode;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MvcResult;
import static org.assertj.core.api.Assertions.assertThat;

class PolicyIntegrationIT extends ApiIntegrationSupport {
    @Autowired JdbcTemplate db;

    static Map<String,Object> policyPayload(long institution,String amount,long email,long remote) {
        var value=new LinkedHashMap<String,Object>();value.put("institutionId",institution);value.put("folio","POL-"+UUID.randomUUID());
        value.put("description","Póliza de atención SIABUC contratada por la biblioteca");value.put("validFrom","2026-01-01");value.put("validUntil","2026-12-31");
        value.put("agreedAmount",new BigDecimal(amount));value.put("emailMinutes",email);value.put("remoteMinutes",remote);return value;
    }
    private long policy(long institution,String amount,long email,long remote) throws Exception {
        return success(admin.post("/policies",policyPayload(institution,amount,email,remote))).path("policy").path("id").asLong();
    }
    private Client billing() throws Exception {
        String name=unique("billingpolicy");var value=new LinkedHashMap<String,Object>();value.put("username",name);value.put("displayName","Cobranza de pólizas");
        value.put("password",PASSWORD);value.put("role","BILLING");value.put("active",true);value.put("email","polizas@example.test");
        success(admin.post("/users",value));return login(name,PASSWORD);
    }
    private JsonNode get(long policy) throws Exception { return success(admin.get("/policies/"+policy)); }
    private long count(String sql,long id) { return db.queryForObject(sql,Long.class,id); }

    @Test void billingCanManagePoliciesWithoutCreditingHoursAndClientsCannotReadThem() throws Exception {
        long institution=institution(10,20);Client billing=billing(),client=institutionUser(institution);
        var input=policyPayload(institution,"1234.50",600,300);
        JsonNode created=success(billing.post("/policies",input));long id=created.path("policy").path("id").asLong();
        assertThat(created.path("policy").path("currency").asText()).isEqualTo("MXN");
        assertThat(created.path("policy").path("protectedHistory").asBoolean()).isFalse();
        assertThat(created.path("history")).hasSize(1);assertThat(created.has("payments")).isFalse();assertBalance(institution,0,10,0,20);
        input.put("description","Contrato corregido antes de recibir pagos");input.put("agreedAmount",new BigDecimal("1500.00"));
        JsonNode updated=success(billing.put("/policies/"+id,input));assertThat(updated.path("history")).hasSize(2);
        assertThat(updated.path("history").get(0).path("description").asText()).contains("Antes:","Después:","Contrato corregido");
        assertThat(success(billing.get("/policies?institutionId="+institution))).hasSize(1);
        for(String path:List.of("/policies","/policies/"+id,"/policies?institutionId="+institution))assertStatus(client.get(path),403);
        assertStatus(client.post("/policies",input),403);assertStatus(client.put("/policies/"+id,input),403);
        assertStatus(client.post("/policies/"+id+"/cancel",Map.of("reason","Sin permiso")),403);
        assertStatus(billing.raw("POST","/policies",input,false),403);
        JsonNode cancelled=success(billing.post("/policies/"+id+"/cancel",Map.of("reason","Cliente decide no contratar")));
        assertThat(cancelled.path("policy").path("status").asText()).isEqualTo("CANCELLED");assertThat(cancelled.path("history")).hasSize(3);
        assertBalance(institution,0,10,0,20);
    }

    @Test void dateValidityIsInformationalButCancelledPoliciesAndInvalidContractsAreRejected() throws Exception {
        long institution=institution(0,0);var input=policyPayload(institution,"100",10,10);input.put("validFrom","2000-01-01");input.put("validUntil","2000-12-31");
        JsonNode created=success(admin.post("/policies",input));long policy=created.path("policy").path("id").asLong();
        assertThat(created.path("policy").path("validity").asText()).isEqualTo("EXPIRED");
        assertBalance(institution,0,0,0,0);
        var duplicate=new LinkedHashMap<>(input);duplicate.put("folio","  "+input.get("folio").toString().toLowerCase()+"  ");assertStatus(admin.post("/policies",duplicate),409);
        for(var invalid:Map.<String,Object>of("agreedAmount",new BigDecimal("1.001"),"description","","emailMinutes",-1,"validUntil","1999-12-31","remoteMinutes",1.5).entrySet()) {
            var bad=new LinkedHashMap<>(input);bad.put("folio","BAD-"+UUID.randomUUID());bad.put(invalid.getKey(),invalid.getValue());assertStatus(admin.post("/policies",bad),400);
        }
        var future=policyPayload(institution,"50",10,0);future.put("validFrom","2090-01-01");future.put("validUntil","2090-12-31");
        assertThat(success(admin.post("/policies",future)).path("policy").path("validity").asText()).isEqualTo("UPCOMING");
    }

}
