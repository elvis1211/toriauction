package com.nexus.config;

import org.springframework.boot.autoconfigure.flyway.FlywayMigrationStrategy;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import javax.sql.DataSource;
import java.sql.SQLException;

@Configuration
public class DemoDatabaseGuard {
    @Bean
    FlywayMigrationStrategy demoFlyway(DataSource dataSource, Environment environment) {
        return flyway -> {
            try (var connection = dataSource.getConnection()) {
                String catalog = connection.getCatalog();
                boolean demoDatabase = "torii_demo_db".equals(catalog);
                if (demoDatabase != environment.matchesProfiles("demo")) {
                    throw new IllegalStateException("Backend demo và cơ sở dữ liệu torii_demo_db phải được dùng cùng nhau.");
                }
                if ("PostgreSQL".equals(connection.getMetaData().getDatabaseProductName())) {
                    try (var check = connection.createStatement();
                         var result = check.executeQuery("""
                                 SELECT to_regclass('qa_catalog.batches') IS NOT NULL AS has_qa_catalog,
                                        inet_server_addr() = inet '127.0.0.1'
                                            AND inet_client_addr() = inet '127.0.0.1' AS is_local
                                 """)) {
                        if (result.next() && result.getBoolean("has_qa_catalog")
                                && (!"torii_db".equals(catalog) || !result.getBoolean("is_local")
                                    || !environment.matchesProfiles("dev")
                                    || environment.matchesProfiles("prod", "production", "staging")
                                    || !"127.0.0.1".equals(environment.getProperty("server.address"))
                                    || "production".equalsIgnoreCase(environment.getProperty("GHN_ENV", "staging")))) {
                            throw new IllegalStateException("Dữ liệu Torii QA yêu cầu profile dev trên loopback và GHN ngoài Production.");
                        }
                    }
                }
            } catch (SQLException ex) {
                throw new IllegalStateException("Không kiểm tra được cách ly cơ sở dữ liệu Torii.", ex);
            }
            flyway.migrate();
        };
    }
}
