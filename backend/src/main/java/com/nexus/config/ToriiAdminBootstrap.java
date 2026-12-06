package com.nexus.config;

import com.nexus.modules.user.domain.User;
import com.nexus.modules.user.domain.Role;
import com.nexus.modules.user.repository.UserRepository;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.util.Set;
import java.util.UUID;

@Configuration
class ToriiAdminBootstrap {
    @Bean
    ApplicationRunner createInitialAdmin(Environment environment, UserRepository users, PasswordEncoder passwords) {
        return args -> {
            String email = environment.getProperty("TORII_INITIAL_ADMIN_EMAIL", "").strip().toLowerCase(java.util.Locale.ROOT);
            String password = environment.getProperty("TORII_INITIAL_ADMIN_PASSWORD", "");
            if (email.isEmpty() && password.isEmpty()) return;
            if (!email.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+") || password.length() < 16) {
                throw new IllegalArgumentException("Cấu hình quản trị ban đầu yêu cầu email và mật khẩu tối thiểu 16 ký tự.");
            }
            if (users.findByEmail(email).isPresent()) return;
            if (users.findAll().stream().anyMatch(u -> u.isActive() && u.getRoles().contains(Role.ADMIN))) {
                throw new IllegalStateException("Torii đã có quản trị viên hoạt động.");
            }
            User admin = new User(UUID.randomUUID().toString(), "Quản trị Torii", email, passwords.encode(password));
            admin.setVerified(true);
            admin.setRoles(Set.of(Role.ADMIN));
            users.save(admin);
        };
    }
}
