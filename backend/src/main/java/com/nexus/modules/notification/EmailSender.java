package com.nexus.modules.notification;

public interface EmailSender {

    void sendOtpEmail(String toEmail, String otpCode);

    void sendNotificationEmail(String toEmail, String subject, String content);
}
