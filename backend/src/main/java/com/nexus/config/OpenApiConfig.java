package com.nexus.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

/**
 * OpenAPI 3.0 / Swagger UI Configuration
 */
@Configuration
public class OpenApiConfig {

    @Value("${nexus.openapi.server-url:http://127.0.0.1:8184}")
    private String serverUrl;

    @Bean
    public OpenAPI customOpenAPI() {
        final String securitySchemeName = "BearerAuth";

        return new OpenAPI()
                .info(new Info()
                        .title("Nexus E-Commerce & Auction Platform API")
                        .description("Đặc tả kỹ thuật RESTful API nền tảng thương mại điện tử và đấu giá trực tuyến Nexus (MVP v0.4).")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("Nexus Engineering Team")
                                .email("dev@nexus.vn"))
                        .license(new License().name("Proprietary")))
                .servers(List.of(
                        new Server().url(serverUrl).description("Local Development Server")
                ))
                .addSecurityItem(new SecurityRequirement().addList(securitySchemeName))
                .components(new Components()
                        .addSecuritySchemes(securitySchemeName,
                                new SecurityScheme()
                                        .name(securitySchemeName)
                                        .type(SecurityScheme.Type.HTTP)
                                        .scheme("bearer")
                                        .bearerFormat("JWT")
                                        .description("Nhập Access Token JWT (Bearer {token})")));
    }
}
