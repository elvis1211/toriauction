package com.nexus.modules.notification;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import jakarta.mail.*;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.io.UnsupportedEncodingException;
import java.util.Properties;

/**
 * Real Email Provider Adapter for Torii Platform.
 * Supports SMTP (Gmail, SendGrid, Amazon SES, Mailgun, custom SMTP servers)
 * Configured securely via environment variables or application properties.
 *
 * Strict Security Rules:
 * 1. TestEmailSender is quarantined to @Profile("test").
 * 2. RealEmailSender operates on @Profile("!test & !demo").
 * 3. Never logs raw OTP or credentials.
 * 4. Rejects delivery with BLOCKED_BY_EMAIL_PROVIDER if required credentials are unconfigured.
 */
@Service
@Profile("!test & !demo")
public class RealEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(RealEmailSender.class);

    @Value("${nexus.mail.provider:${MAIL_PROVIDER:smtp}}")
    private String mailProvider;

    @Value("${nexus.mail.host:${MAIL_HOST:}}")
    private String mailHost;

    @Value("${nexus.mail.port:${MAIL_PORT:587}}")
    private int mailPort;

    @Value("${nexus.mail.username:${MAIL_USERNAME:}}")
    private String mailUsername;

    @Value("${nexus.mail.password:${MAIL_PASSWORD:}}")
    private String mailPassword;

    @Value("${nexus.mail.from:${MAIL_FROM:no-reply@nexus.vn}}")
    private String mailFrom;

    @Value("${nexus.mail.from-name:${MAIL_FROM_NAME:Torii Platform}}")
    private String mailFromName;

    @Override
    public void sendOtpEmail(String toEmail, String otpCode) {
        validateEmailConfiguration();

        String subject = "Mã xác thực OTP đăng ký tài khoản — Torii Platform";
        String htmlContent = buildOtpHtmlTemplate(otpCode);

        sendMimeEmail(toEmail, subject, htmlContent);
        log.info("[REAL-EMAIL-PROVIDER] OTP email successfully dispatched to [{}] via provider [{}]",
                maskEmail(toEmail), mailProvider);
    }

    @Override
    public void sendNotificationEmail(String toEmail, String subject, String content) {
        validateEmailConfiguration();
        sendMimeEmail(toEmail, subject, content);
        log.info("[REAL-EMAIL-PROVIDER] Notification email dispatched to [{}]", maskEmail(toEmail));
    }

    private boolean isEmailConfigured() {
        return StringUtils.hasText(mailHost) && StringUtils.hasText(mailUsername) && StringUtils.hasText(mailPassword);
    }

    private void validateEmailConfiguration() {
        if (!isEmailConfigured()) {
            log.warn("[REAL-EMAIL-PROVIDER] Missing email credentials (MAIL_HOST, MAIL_USERNAME, or MAIL_PASSWORD is empty). Delivery blocked.");
            throw new BusinessException(ErrorCode.BLOCKED_BY_EMAIL_PROVIDER,
                    "Dịch vụ gửi email chưa được cấu hình (thiếu MAIL_HOST, MAIL_USERNAME hoặc MAIL_PASSWORD). Vui lòng cấu hình biến môi trường trước khi gửi OTP thật.");
        }
    }

    private void sendMimeEmail(String toEmail, String subject, String htmlContent) {
        Properties props = new Properties();
        props.put("mail.smtp.host", mailHost.trim());
        props.put("mail.smtp.port", String.valueOf(mailPort));
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.starttls.enable", "true");
        props.put("mail.smtp.starttls.required", "true");
        props.put("mail.smtp.ssl.protocols", "TLSv1.2 TLSv1.3");
        props.put("mail.smtp.connectiontimeout", "10000");
        props.put("mail.smtp.timeout", "10000");
        props.put("mail.smtp.writetimeout", "10000");

        Session session = Session.getInstance(props, new Authenticator() {
            @Override
            protected PasswordAuthentication getPasswordAuthentication() {
                return new PasswordAuthentication(mailUsername.trim(), mailPassword.trim());
            }
        });

        try {
            MimeMessage message = new MimeMessage(session);
            try {
                message.setFrom(new InternetAddress(mailFrom.trim(), mailFromName));
            } catch (UnsupportedEncodingException e) {
                message.setFrom(new InternetAddress(mailFrom.trim()));
            }
            message.setRecipient(Message.RecipientType.TO, new InternetAddress(toEmail.trim()));
            message.setSubject(subject, "UTF-8");
            message.setContent(htmlContent, "text/html; charset=UTF-8");

            Transport.send(message);
        } catch (MessagingException e) {
            log.error("[REAL-EMAIL-PROVIDER] Failed to send email to [{}]: {}", maskEmail(toEmail), e.getMessage());
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR,
                    "Không thể gửi email OTP qua máy chủ " + mailHost + ": " + e.getMessage());
        }
    }

    private String buildOtpHtmlTemplate(String otpCode) {
        return "<!DOCTYPE html>"
                + "<html>"
                + "<head><meta charset='UTF-8'></head>"
                + "<body style='margin:0;padding:24px;background-color:#080c14;font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,sans-serif;color:#f1f5f9;'>"
                + "  <div style='max-width:540px;margin:0 auto;background-color:#0f172a;border:1px solid #334155;border-radius:16px;overflow:hidden;'>"
                + "    <div style='background:linear-gradient(135deg,#991b1b,#dc2626);padding:24px 32px;text-align:center;'>"
                + "      <h1 style='margin:0;color:#ffffff;font-size:20px;letter-spacing:2px;font-weight:700;'>TORII | 鳥居</h1>"
                + "      <p style='margin:6px 0 0 0;color:#fecaca;font-size:12px;letter-spacing:1px;text-transform:uppercase;'>Sàn Đấu Giá & Thương Mại Đồ Sưu Tầm</p>"
                + "    </div>"
                + "    <div style='padding:32px;'>"
                + "      <h2 style='margin:0 0 12px 0;font-size:18px;color:#f8fafc;'>Xác nhận đăng ký tài khoản</h2>"
                + "      <p style='margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#94a3b8;'>Cảm ơn bạn đã lựa chọn nền tảng Torii. Dưới đây là mã xác thực OTP dùng để kích hoạt tài khoản của bạn:</p>"
                + "      <div style='background-color:#1e293b;border:2px dashed #dc2626;border-radius:12px;padding:20px;text-align:center;margin:0 0 24px 0;'>"
                + "        <span style='font-size:36px;font-weight:800;letter-spacing:8px;color:#f8fafc;font-family:monospace;'>" + otpCode + "</span>"
                + "      </div>"
                + "      <p style='margin:0 0 8px 0;font-size:13px;color:#f59e0b;'>⚠️ <strong>Lưu ý bảo mật quan trọng:</strong></p>"
                + "      <ul style='margin:0 0 24px 0;padding-left:20px;font-size:12px;color:#94a3b8;line-height:1.6;'>"
                + "        <li>Mã xác thực có hiệu lực trong <strong>5 phút</strong> kể từ thời điểm gửi.</li>"
                + "        <li>Mỗi mã chỉ được sử dụng duy nhất một lần.</li>"
                + "        <li>Tuyệt đối <strong>không chia sẻ</strong> mã xác thực này cho bất kỳ ai, kể cả nhân viên sàn Torii.</li>"
                + "      </ul>"
                + "      <p style='margin:0;font-size:12px;color:#64748b;line-height:1.5;'>Nếu bạn không thực hiện đăng ký tài khoản tại Torii, vui lòng bỏ qua thư điện tử này.</p>"
                + "    </div>"
                + "    <div style='background-color:#090d16;padding:16px 32px;border-top:1px solid #1e293b;text-align:center;font-size:11px;color:#64748b;'>"
                + "      © 2026 Torii Platform. Mọi quyền được bảo lưu."
                + "    </div>"
                + "  </div>"
                + "</body>"
                + "</html>";
    }

    private String maskEmail(String email) {
        if (!StringUtils.hasText(email)) return "";
        int atIdx = email.indexOf('@');
        if (atIdx <= 1) return "***" + email.substring(Math.max(0, atIdx));
        return email.charAt(0) + "***" + email.substring(atIdx - 1);
    }
}
