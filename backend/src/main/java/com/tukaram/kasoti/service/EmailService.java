package com.tukaram.kasoti.service;

import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

/**
 * Sends account emails over SMTP.
 *
 * <p>SMTP is configured with the standard Spring properties, usually as env vars:
 * SPRING_MAIL_HOST, SPRING_MAIL_PORT, SPRING_MAIL_USERNAME, SPRING_MAIL_PASSWORD, and
 * MAIL_FROM for the sender address. Without SPRING_MAIL_HOST no mail sender exists;
 * then nothing is sent and, only if app.mail.log-reset-tokens is true (dev profile),
 * the reset token is written to the log so the flow can be tested locally.
 *
 * <p>Sending is asynchronous so the forgot-password response takes the same time
 * whether or not the email address is registered.
 */
@Slf4j
@Service
public class EmailService {

    private final ObjectProvider<JavaMailSender> mailSender;
    private final String host;
    private final String from;
    private final boolean logResetTokens;

    public EmailService(ObjectProvider<JavaMailSender> mailSender,
            @Value("${spring.mail.host:}") String host,
            @Value("${app.mail.from:}") String from,
            @Value("${app.mail.log-reset-tokens:false}") boolean logResetTokens) {
        this.mailSender = mailSender;
        this.host = host;
        this.from = from;
        this.logResetTokens = logResetTokens;
    }

    @PostConstruct
    void logConfiguration() {
        if (isConfigured()) {
            log.info("Email enabled via SMTP host {}", host);
            if (from.isBlank()) {
                log.warn("MAIL_FROM is not set; many SMTP providers reject mail without a sender address");
            }
        } else if (!logResetTokens) {
            log.warn("Email is not configured (SPRING_MAIL_HOST is empty): password reset emails will not be sent");
        }
    }

    /**
     * An empty SPRING_MAIL_HOST (e.g. an unset variable in docker-compose) still makes
     * Spring create a mail sender, so the host is checked too.
     */
    private boolean isConfigured() {
        return !host.isBlank() && mailSender.getIfAvailable() != null;
    }

    @Async
    public void sendPasswordResetEmail(String to, String token, int expiryMinutes) {
        JavaMailSender sender = isConfigured() ? mailSender.getIfAvailable() : null;
        if (sender == null) {
            if (logResetTokens) {
                log.warn("[DEV ONLY] Email is not configured. Password reset token for {}: {}", to, token);
            } else {
                log.warn("Email is not configured (SPRING_MAIL_HOST); password reset email was not sent");
            }
            return;
        }

        SimpleMailMessage message = new SimpleMailMessage();
        if (!from.isBlank()) {
            message.setFrom(from);
        }
        message.setTo(to);
        message.setSubject("Kasoti password reset");
        message.setText("""
                Someone asked to reset the password of your Kasoti account.

                Your reset token is:

                %s

                On the sign-in page choose "Forgot password?", then paste this token in the
                reset form together with your new password. The token works once and expires
                in %d minutes.

                If you didn't ask for this, ignore this email: your password stays the same.
                """.formatted(token, expiryMinutes));

        try {
            sender.send(message);
        } catch (MailException e) {
            log.error("Could not send password reset email: {}", e.getMessage());
        }
    }
}
