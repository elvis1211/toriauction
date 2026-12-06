package com.nexus.modules.notification;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;

@Service
@Profile("demo & !test")
public class DemoEmailSender implements EmailSender {
    @Override
    public void sendOtpEmail(String toEmail, String otpCode) {
        // Demo accounts are pre-provisioned; no outbound delivery.
    }

    @Override
    public void sendNotificationEmail(String toEmail, String subject, String body) {
        // Demo activity stays local.
    }
}
