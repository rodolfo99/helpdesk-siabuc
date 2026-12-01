package mx.siabuc.helpdesk;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import static org.assertj.core.api.Assertions.assertThat;

class RetiredModulesIntegrationIT extends ApiIntegrationSupport {
    @Autowired JdbcTemplate db;

    @Test void removedRoutesRejectEveryRoleIncludingAdministratorsWithoutChangingBalances() throws Exception {
        long institution=institution(60,30),caseId=supportCase(institution,"EMAIL");
        Client customer=institutionUser(institution);
        String techName=unique("retiredtech"),billingName=unique("retiredbilling");
        for(var role:Map.of(techName,"TECH",billingName,"BILLING").entrySet())
            success(admin.post("/users",Map.of("username",role.getKey(),"displayName","Personal de prueba",
                "role",role.getValue(),"password",PASSWORD,"active",true)));
        long payments=db.queryForObject("SELECT count(*) FROM payments",Long.class);
        for(Client client:List.of(admin,customer,login(techName,PASSWORD),login(billingName,PASSWORD))) {
            for(String path:List.of("/payments","/payments/1/void","/payments/1/receipt.pdf",
                "/payment-attachments/1/download","/payment-requests","/payment-requests/1/approve",
                "/installments","/reconciliation/imports","/client-finance","/client-finance-access",
                "/statements","/reports/support","/reports/billing","/satisfaction","/satisfaction/cases/"+caseId,
                "/backups/status","/backups/run","/timers/1/commit",
                "/cases/"+caseId+"/timer","/cases/"+caseId+"/timer/start","/cases/"+caseId+"/satisfaction")) {
                assertStatus(client.get(path),403);
                assertStatus(client.post(path,Map.of()),403);
            }
        }
        assertThat(db.queryForObject("SELECT count(*) FROM payments",Long.class)).isEqualTo(payments);
        assertBalance(institution,0,60,0,30);
        addEntry(admin,caseId,"Atención registrada manualmente","EMAIL",7,false,200);
        assertBalance(institution,7,53,0,30);
    }

    @Test void historicalFinancialPoliciesRemainProtectedWithoutExposingPaymentOperations() throws Exception {
        long institution=institution(60,30),actor=success(admin.get("/auth/me")).path("id").asLong();
        var input=PolicyIntegrationIT.policyPayload(institution,"100",60,30);
        long policy=success(admin.post("/policies",input)).path("policy").path("id").asLong();
        db.update("INSERT INTO policy_installments(policy_id,request_id,due_on,amount,description,created_by) VALUES (?,?::uuid,CURRENT_DATE,100,'Compromiso histórico',?)",
            policy,java.util.UUID.randomUUID().toString(),actor);
        var detail=success(admin.get("/policies/"+policy));
        assertThat(detail.path("policy").path("protectedHistory").asBoolean()).isTrue();
        assertThat(detail.has("payments")).isFalse();
        assertThat(detail.path("policy").has("paidAmount")).isFalse();
        assertStatus(admin.put("/policies/"+policy,input),409);
        assertStatus(admin.post("/policies/"+policy+"/cancel",Map.of("reason","No alterar contratos históricos")),409);
        assertThat(db.queryForObject("SELECT count(*) FROM policy_installments WHERE policy_id=?",Long.class,policy)).isEqualTo(1);
        assertBalance(institution,0,60,0,30);
    }
}
