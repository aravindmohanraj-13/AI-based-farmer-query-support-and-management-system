package com.project.service;

import com.project.auth.entity.AppUser;
import com.project.auth.entity.OtpStatus;
import com.project.auth.entity.OtpVerification;
import com.project.dto.OtpResponse;
import com.project.dto.ResendOtpRequest;
import com.project.dto.SendOtpRequest;
import com.project.dto.VerifyOtpRequest;
import com.project.exception.OtpException;
import com.project.repository.AppUserRepository;
import com.project.repository.OtpVerificationRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@Slf4j
public class OtpService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final OtpVerificationRepository otpRepository;
    private final AppUserRepository userRepository;
    private final EmailService emailService;
    private final SmsService smsService;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.otp.expiry-minutes:5}")
    private int expiryMinutes = 5;

    @Value("${app.otp.max-attempts:5}")
    private int maxAttempts = 5;

    @Value("${app.otp.resend-cooldown-seconds:60}")
    private int resendCooldownSeconds = 60;

    public OtpService(OtpVerificationRepository otpRepository,
                      AppUserRepository userRepository,
                      EmailService emailService,
                      SmsService smsService,
                      PasswordEncoder passwordEncoder) {
        this.otpRepository = otpRepository;
        this.userRepository = userRepository;
        this.emailService = emailService;
        this.smsService = smsService;
        this.passwordEncoder = passwordEncoder;
    }

    /**
     * Generate and dispatch a secure OTP to user's Email and/or Mobile Phone
     */
    @Transactional
    public OtpResponse sendOtp(SendOtpRequest request) {
        String email = normalizeEmail(request.getEmail());
        String phone = smsService.normalizePhone(request.getPhone());

        if (email.isBlank() && phone.isBlank()) {
            throw new OtpException("At least an Email address or Mobile phone number is required.");
        }

        // 1. Rate Limiting Check (1 request per 60s, max 5 in 15 minutes)
        checkRateLimits(email, phone);

        // 2. Associate with existing registered user if available
        Long userId = null;
        if (!email.isBlank()) {
            Optional<AppUser> userByEmail = userRepository.findByEmail(email);
            if (userByEmail.isPresent()) {
                userId = userByEmail.get().getId();
            }
        }

        // 3. Cryptographically Secure OTP Generation
        String rawOtp = generateSecureOtp();
        String otpHash = passwordEncoder.encode(rawOtp);
        String verificationId = "v_" + UUID.randomUUID().toString().replace("-", "");
        Instant now = Instant.now();
        Instant expiresAt = now.plus(Duration.ofMinutes(expiryMinutes));

        // 4. Save entity to database
        OtpVerification verification = OtpVerification.builder()
                .verificationId(verificationId)
                .userId(userId)
                .email(email.isBlank() ? null : email)
                .phone(phone.isBlank() ? null : phone)
                .otpHash(otpHash)
                .status(OtpStatus.PENDING)
                .attemptCount(0)
                .createdAt(now)
                .expiresAt(expiresAt)
                .emailSent(false)
                .smsSent(false)
                .build();

        // 5. Send via SMTP Email using purpose-specific email templates
        boolean emailSuccess = false;
        if (!email.isBlank()) {
            String purpose = request.getPurpose() != null ? request.getPurpose().toUpperCase() : "REGISTRATION";
            if (purpose.contains("PASSWORD") || purpose.contains("RESET") || purpose.contains("FORGOT")) {
                emailSuccess = emailService.sendForgotPasswordOtpEmail(email, rawOtp, request.getName());
            } else {
                emailSuccess = emailService.sendRegistrationOtpEmail(email, rawOtp, request.getName());
            }
            verification.setEmailSent(emailSuccess);
        }

        // 6. Send via SMS API
        boolean smsSuccess = false;
        if (!phone.isBlank()) {
            smsSuccess = smsService.sendOtpSms(phone, rawOtp);
            verification.setSmsSent(smsSuccess);
        }

        otpRepository.save(verification);

        log.info("[OtpService] OTP generated (ID: {}) for Email: {}, Phone: {}. EmailSent: {}, SmsSent: {}",
                verificationId, maskEmail(email), smsService.maskPhone(phone), emailSuccess, smsSuccess);

        return OtpResponse.builder()
                .success(true)
                .verificationId(verificationId)
                .message("OTP sent successfully.")
                .emailSent(email.isBlank() ? null : emailSuccess)
                .smsSent(phone.isBlank() ? null : smsSuccess)
                .maskedEmail(email.isBlank() ? null : maskEmail(email))
                .maskedPhone(phone.isBlank() ? null : smsService.maskPhone(phone))
                .resendCooldownSeconds(resendCooldownSeconds)
                .build();
    }

    /**
     * Verify submitted 6-digit OTP code against stored BCrypt hash
     */
    @Transactional
    public OtpResponse verifyOtp(VerifyOtpRequest request) {
        String verificationId = request.getVerificationId().trim();
        String submittedOtp = request.getOtp().trim();

        OtpVerification record = otpRepository.findByVerificationId(verificationId)
                .orElseThrow(() -> new OtpException("Invalid or expired verification session.", HttpStatus.NOT_FOUND));

        // 1. Check if already verified
        if (record.getStatus() == OtpStatus.VERIFIED) {
            throw new OtpException("OTP has already been used.", HttpStatus.BAD_REQUEST);
        }

        // 2. Check if locked due to previous excessive attempts
        if (record.getStatus() == OtpStatus.LOCKED || record.getAttemptCount() >= maxAttempts) {
            throw new OtpException("Too many incorrect attempts. Please request a new OTP.", HttpStatus.TOO_MANY_REQUESTS);
        }

        // 3. Check expiration
        if (Instant.now().isAfter(record.getExpiresAt())) {
            record.setStatus(OtpStatus.EXPIRED);
            otpRepository.save(record);
            throw new OtpException("OTP expired. Please request a new OTP.", HttpStatus.BAD_REQUEST);
        }

        // 4. BCrypt Comparison
        boolean matches = passwordEncoder.matches(submittedOtp, record.getOtpHash());

        if (!matches) {
            record.setAttemptCount(record.getAttemptCount() + 1);
            int remaining = Math.max(0, maxAttempts - record.getAttemptCount());

            if (record.getAttemptCount() >= maxAttempts) {
                record.setStatus(OtpStatus.LOCKED);
                otpRepository.save(record);
                log.warn("[OtpService] Verification ID {} locked after {} failed attempts", verificationId, maxAttempts);
                throw new OtpException("Too many incorrect attempts. Please request a new OTP.", HttpStatus.TOO_MANY_REQUESTS, 0);
            }

            otpRepository.save(record);
            log.warn("[OtpService] Incorrect OTP for ID {}. Remaining attempts: {}", verificationId, remaining);
            throw new OtpException(String.format("Invalid OTP. %d attempts remaining.", remaining), HttpStatus.BAD_REQUEST, remaining);
        }

        // 5. Mark VERIFIED
        record.setStatus(OtpStatus.VERIFIED);
        record.setVerifiedAt(Instant.now());
        otpRepository.save(record);

        log.info("[OtpService] Verification successful for ID: {} (User ID: {})", verificationId, record.getUserId());

        return OtpResponse.builder()
                .success(true)
                .verificationId(verificationId)
                .message("OTP verified successfully.")
                .build();
    }

    /**
     * Resend a fresh OTP and invalidate the previous session
     */
    @Transactional
    public OtpResponse resendOtp(ResendOtpRequest request) {
        String verificationId = request.getVerificationId().trim();

        OtpVerification previousRecord = otpRepository.findByVerificationId(verificationId)
                .orElse(null);

        String email = previousRecord != null && previousRecord.getEmail() != null
                ? previousRecord.getEmail()
                : normalizeEmail(request.getEmail());

        String phone = previousRecord != null && previousRecord.getPhone() != null
                ? previousRecord.getPhone()
                : smsService.normalizePhone(request.getPhone());

        // Invalidate prior record
        if (previousRecord != null) {
            previousRecord.setStatus(OtpStatus.EXPIRED);
            otpRepository.save(previousRecord);
        }

        return sendOtp(SendOtpRequest.builder()
                .email(email)
                .phone(phone)
                .build());
    }

    /**
     * Generate cryptographically secure 6-digit integer string (100000 to 999999)
     */
    private String generateSecureOtp() {
        int code = 100000 + SECURE_RANDOM.nextInt(900000);
        return String.valueOf(code);
    }

    /**
     * Rate limiting: enforce 60s cooldown and 15-minute quota
     */
    private void checkRateLimits(String email, String phone) {
        Instant now = Instant.now();

        // 60-second cooldown on recent record
        if (!email.isBlank()) {
            Optional<OtpVerification> recent = otpRepository.findTopByEmailOrderByCreatedAtDesc(email);
            if (recent.isPresent()) {
                long elapsed = Duration.between(recent.get().getCreatedAt(), now).getSeconds();
                if (elapsed < resendCooldownSeconds) {
                    throw new OtpException(String.format("Please wait %d seconds before requesting a new OTP.", resendCooldownSeconds - elapsed));
                }
            }
        } else if (!phone.isBlank()) {
            Optional<OtpVerification> recent = otpRepository.findTopByPhoneOrderByCreatedAtDesc(phone);
            if (recent.isPresent()) {
                long elapsed = Duration.between(recent.get().getCreatedAt(), now).getSeconds();
                if (elapsed < resendCooldownSeconds) {
                    throw new OtpException(String.format("Please wait %d seconds before requesting a new OTP.", resendCooldownSeconds - elapsed));
                }
            }
        }

        // Max 5 OTPs within 15 minutes
        Instant fifteenMinAgo = now.minus(Duration.ofMinutes(15));
        if (!email.isBlank()) {
            List<OtpVerification> recentList = otpRepository.findByEmailAndCreatedAtAfter(email, fifteenMinAgo);
            if (recentList.size() >= 5) {
                throw new OtpException("Maximum OTP requests exceeded. Please try again in 15 minutes.", HttpStatus.TOO_MANY_REQUESTS);
            }
        }
        if (!phone.isBlank()) {
            List<OtpVerification> recentList = otpRepository.findByPhoneAndCreatedAtAfter(phone, fifteenMinAgo);
            if (recentList.size() >= 5) {
                throw new OtpException("Maximum OTP requests exceeded. Please try again in 15 minutes.", HttpStatus.TOO_MANY_REQUESTS);
            }
        }
    }

    private String normalizeEmail(String email) {
        return (email != null) ? email.trim().toLowerCase() : "";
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
