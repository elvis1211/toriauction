package com.nexus.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.net.URI;
import java.util.Arrays;
import java.util.List;

/**
 * Cross-Origin Resource Sharing (CORS) Configuration
 * Supports React Frontend with Credentials (Cookies).
 * SEC-CORS-01: Loopback origin patterns are restricted strictly to dev/demo/test profiles;
 * staging/prod permit only explicitly configured HTTPS origins without wildcards.
 */
@Configuration
public class CorsConfig {

    @Value("${nexus.cors.allowed-origins:http://127.0.0.1:5184}")
    private List<String> allowedOrigins;

    private final Environment environment;

    public CorsConfig(Environment environment) {
        this.environment = environment;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        boolean isStrictRemoteEnv = environment.matchesProfiles("staging", "prod", "production");
        boolean isLocalLoopbackProfile = !isStrictRemoteEnv
                && environment.matchesProfiles("dev", "demo", "test");

        List<String> sanitized = (allowedOrigins == null ? List.<String>of() : allowedOrigins).stream()
                .map(origin -> origin == null ? "" : origin.strip())
                .filter(origin -> !origin.isEmpty() && !"*".equals(origin) && !origin.contains("*"))
                .filter(origin -> !isStrictRemoteEnv || isApprovedHttpsOrigin(origin))
                .toList();

        configuration.setAllowedOrigins(sanitized);
        if (isLocalLoopbackProfile) {
            configuration.setAllowedOriginPatterns(Arrays.asList(
                    "http://localhost:*",
                    "http://127.0.0.1:*"
            ));
        }
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList(
                "Authorization",
                "Content-Type",
                "X-Correlation-Id",
                "Idempotency-Key",
                "Accept",
                "Origin"
        ));
        configuration.setExposedHeaders(List.of("X-Correlation-Id"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    private static boolean isApprovedHttpsOrigin(String origin) {
        try {
            URI uri = URI.create(origin);
            String host = uri.getHost();
            return "https".equalsIgnoreCase(uri.getScheme())
                    && host != null
                    && !"localhost".equalsIgnoreCase(host)
                    && !"127.0.0.1".equals(host)
                    && uri.getUserInfo() == null
                    && (uri.getPath() == null || uri.getPath().isEmpty())
                    && uri.getQuery() == null
                    && uri.getFragment() == null;
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
