package com.nexus.modules.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@Service
@Profile("test")
public class TestEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(TestEmailSender.class);
    private final ConcurrentMap<String, String> lastSentOtpByEmail = new ConcurrentHashMap<>();

    @Override
    public void sendOtpEmail(String toEmail, String otpCode) {
        lastSentOtpByEmail.put(toEmail.toLowerCase().trim(), otpCode);
        log.info("[TEST-EMAIL-ADAPTER] Simulated OTP sent to {}: [MASKED]", toEmail);
    }

    @Override
    public void sendNotificationEmail(String toEmail, String subject, String content) {
        log.info("[TEST-EMAIL-ADAPTER] Simulated notification to {}: Subject='{}'", toEmail, subject);
    }

    public String getLastSentOtp(String email) {
        return lastSentOtpByEmail.get(email.toLowerCase().trim());
    }

    public void clear() {
        lastSentOtpByEmail.clear();
    }
}
