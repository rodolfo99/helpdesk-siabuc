package mx.siabuc.helpdesk;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.mock.env.MockEnvironment;

import static org.assertj.core.api.Assertions.assertThat;

class MailConfigTest {
    @Test
    void springCreatesMailConfigurationFromEnvironmentWhenWebProfileConstructorAlsoExists() {
        var environment = new MockEnvironment()
                .withProperty("app.mail.enabled", "true")
                .withProperty("app.mail.host", "smtp.example.test")
                .withProperty("app.mail.port", "587")
                .withProperty("app.mail.username", "soporte@example.test")
                .withProperty("app.mail.password", "test-only-password")
                .withProperty("app.mail.from-address", "soporte@example.test")
                .withProperty("app.mail.config-key", "test-only-configuration-key");

        try (var context = new AnnotationConfigApplicationContext()) {
            context.setEnvironment(environment);
            context.register(MailConfig.class);
            context.refresh();

            MailConfig config = context.getBean(MailConfig.class);
            assertThat(config.enabled).isTrue();
            assertThat(config.webOverride).isFalse();
            assertThat(config.host).isEqualTo("smtp.example.test");
            assertThat(config.port).isEqualTo(587);
            assertThat(config.username).isEqualTo("soporte@example.test");
            assertThat(config.password).isEqualTo("test-only-password");
            assertThat(config.configKey).isEqualTo("test-only-configuration-key");
        }
    }
}
