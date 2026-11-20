package br.com.iloca.financeiro;

import io.micronaut.context.ApplicationContext;
import io.micronaut.context.env.Environment;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Garante que este serviço usa o schema iloca_financeiro no database único; resolve só propriedades, sem conectar. */
class DataSourceConfigTest {

    private static final String SCHEMA = "iloca_financeiro";

    @Test
    void usaSchemaDoServicoPorPadrao() {
        try (ApplicationContext ctx = ApplicationContext.builder().build()) {
            Environment env = ctx.getEnvironment().start();
            assertThat(env.getProperty("datasources.default.url", String.class).orElseThrow())
                    .isEqualTo("jdbc:postgresql://localhost:5432/iloca_bd?currentSchema=" + SCHEMA);
            assertThat(env.getProperty("jpa.default.properties.hibernate.default_schema", String.class)).contains(SCHEMA);
            assertThat(env.getProperty("flyway.datasources.default.schemas", String.class)).contains(SCHEMA);
            assertThat(env.getProperty("flyway.datasources.default.default-schema", String.class)).contains(SCHEMA);
            assertThat(env.getProperty("flyway.datasources.default.enabled", Boolean.class)).contains(false);
            assertThat(env.getProperty("flyway.datasources.default.clean-disabled", Boolean.class)).contains(true);
            assertThat(env.getProperty("flyway.datasources.default.create-schemas", Boolean.class)).contains(false);
        }
    }
}
