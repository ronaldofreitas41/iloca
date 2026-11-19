package br.com.iloca.financeiro;

import io.micronaut.runtime.Micronaut;
import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;

/** financeiro-service — contas a receber/pagar, fluxo de caixa, financiamentos, ajudas de motorista. */
@OpenAPIDefinition(
        info = @Info(title = "financeiro-service", version = "1.0", description = "Contas a pagar/receber, contas bancárias, prejuízos e investimentos"),
        security = @SecurityRequirement(name = "bearerAuth"))
@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
public class Application {

    public static void main(String[] args) {
        Micronaut.run(Application.class, args);
    }
}
