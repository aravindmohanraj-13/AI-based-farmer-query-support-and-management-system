package com.project.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:agrisaarthi123@gmail.com}")
    private String smtpUsername;

    @Value("${app.mail.from:AgriSaarthi <agrisaarthi123@gmail.com>}")
    private String fromEmail;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    /**
     * Send Registration Verification OTP Email
     */
    public boolean sendRegistrationOtpEmail(String toEmail, String otp, String name) {
        String subject = "AgriSaarthi - Verify Your Email";
        String body = String.format(
            "Hello,\n\n" +
            "Welcome to AgriSaarthi.\n\n" +
            "Your email verification OTP is:\n\n" +
            "%s\n\n" +
            "This OTP will expire in 5 minutes.\n\n" +
            "If you did not create an AgriSaarthi account, please ignore this email.\n\n" +
            "Regards,\n" +
            "AgriSaarthi Team\n" +
            "agrisaarthi123@gmail.com",
            otp
        );
        return sendEmailInternal(toEmail, subject, body);
    }

    /**
     * Send Forgot Password OTP Email
     */
    public boolean sendForgotPasswordOtpEmail(String toEmail, String otp, String name) {
        String subject = "AgriSaarthi - Password Reset OTP";
        String body = String.format(
            "Hello,\n\n" +
            "We received a request to reset your AgriSaarthi password.\n\n" +
            "Your password reset OTP is:\n\n" +
            "%s\n\n" +
            "This OTP will expire in 5 minutes.\n\n" +
            "If you did not request a password reset, please ignore this email.\n\n" +
            "Regards,\n" +
            "AgriSaarthi Team\n" +
            "agrisaarthi123@gmail.com",
            otp
        );
        return sendEmailInternal(toEmail, subject, body);
    }

    /**
     * General OTP Dispatcher
     */
    public boolean sendOtpEmail(String toEmail, String otp, String name) {
        return sendRegistrationOtpEmail(toEmail, otp, name);
    }

    private boolean sendEmailInternal(String toEmail, String subject, String body) {
        if (toEmail == null || toEmail.isBlank()) {
            log.warn("[EmailService] Recipient email is blank");
            return false;
        }

        // Check if SMTP username is configured
        String sender = (fromEmail != null && !fromEmail.isBlank()) ? fromEmail.trim() : "AgriSaarthi <agrisaarthi123@gmail.com>";

        if (smtpUsername == null || smtpUsername.isBlank()) {
            log.info("=================================================================");
            log.info("✉️ [EmailService:DevSimulation] SMTP username missing in environment.");
            log.info("   Recipient : {}", toEmail);
            log.info("   (Set MAIL_USERNAME and MAIL_PASSWORD to enable live delivery)");
            log.info("=================================================================");
            return true;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(sender);
            message.setTo(toEmail.trim());
            message.setSubject(subject);
            message.setText(body);

            log.info("[EmailService] Dispatching OTP email via Gmail SMTP to {}", maskEmail(toEmail));
            mailSender.send(message);
            log.info("[EmailService] Successfully sent OTP email to {}", maskEmail(toEmail));
            return true;
        } catch (Exception e) {
            log.error("[EmailService] SMTP delivery failed to {}: {}", maskEmail(toEmail), e.getMessage());
            return false;
        }
    }

    private String maskEmail(String email) {
        if (email == null || !email.contains("@")) return email;
        int atIndex = email.indexOf('@');
        String name = email.substring(0, atIndex);
        String domain = email.substring(atIndex);
        if (name.length() <= 2) return name.charAt(0) + "*" + domain;
        return name.charAt(0) + "*".repeat(name.length() - 2) + name.charAt(name.length() - 1) + domain;
    }
}
