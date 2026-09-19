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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Duration;
import java.time.Instant;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class OtpServiceTest {

    @Mock
    private OtpVerificationRepository otpRepository;

    @Mock
    private AppUserRepository userRepository;

    @Mock
    private EmailService emailService;

    @Mock
    private SmsService smsService;

    private PasswordEncoder passwordEncoder;
    private OtpService otpService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        otpService = new OtpService(otpRepository, userRepository, emailService, smsService, passwordEncoder);

        lenient().when(smsService.normalizePhone(anyString())).thenAnswer(invocation -> {
            String raw = invocation.getArgument(0);
            if (raw == null) return "";
            String digits = raw.replaceAll("[^0-9]", "");
            if (digits.length() == 10) return "+91" + digits;
            return "+" + digits;
        });

        lenient().when(smsService.maskPhone(anyString())).thenReturn("+91 ******3210");
    }

    @Test
    @DisplayName("Send OTP: Generates secure BCrypt hash, dispatches SMTP/SMS and saves record")
    void testSendOtpSuccess() {
        SendOtpRequest req = SendOtpRequest.builder()
                .email("farmer.kerala@example.com")
                .phone("9876543210")
                .name("Karthick")
                .build();

        when(userRepository.findByEmail("farmer.kerala@example.com"))
                .thenReturn(Optional.of(AppUser.builder().id(42L).email("farmer.kerala@example.com").build()));

        when(emailService.sendOtpEmail(eq("farmer.kerala@example.com"), anyString(), eq("Karthick")))
                .thenReturn(true);
        when(smsService.sendOtpSms(eq("+919876543210"), anyString()))
                .thenReturn(true);

        OtpResponse response = otpService.sendOtp(req);

        assertNotNull(response);
        assertTrue(response.isSuccess());
        assertNotNull(response.getVerificationId());
        assertTrue(response.getVerificationId().startsWith("v_"));
        assertEquals("OTP sent successfully.", response.getMessage());
        assertTrue(response.getEmailSent());
        assertTrue(response.getSmsSent());

        // Verify entity persisted with BCrypt hash
        ArgumentCaptor<OtpVerification> captor = ArgumentCaptor.forClass(OtpVerification.class);
        verify(otpRepository).save(captor.capture());
        OtpVerification saved = captor.getValue();

        assertEquals(42L, saved.getUserId());
        assertEquals("farmer.kerala@example.com", saved.getEmail());
        assertEquals("+919876543210", saved.getPhone());
        assertEquals(OtpStatus.PENDING, saved.getStatus());
        assertEquals(0, saved.getAttemptCount());
        assertTrue(saved.getOtpHash().startsWith("$2a$") || saved.getOtpHash().startsWith("$2b$"));
    }

    @Test
    @DisplayName("Verify OTP: Validates correct code and updates status to VERIFIED")
    void testVerifyOtpSuccess() {
        String rawOtp = "583214";
        String hashed = passwordEncoder.encode(rawOtp);

        OtpVerification entity = OtpVerification.builder()
                .id(1L)
                .verificationId("v_test123")
                .otpHash(hashed)
                .status(OtpStatus.PENDING)
                .attemptCount(0)
                .createdAt(Instant.now().minus(Duration.ofMinutes(1)))
                .expiresAt(Instant.now().plus(Duration.ofMinutes(4)))
                .build();

        when(otpRepository.findByVerificationId("v_test123")).thenReturn(Optional.of(entity));

        VerifyOtpRequest verifyReq = VerifyOtpRequest.builder()
                .verificationId("v_test123")
                .otp("583214")
                .build();

        OtpResponse res = otpService.verifyOtp(verifyReq);

        assertTrue(res.isSuccess());
        assertEquals("OTP verified successfully.", res.getMessage());
        assertEquals(OtpStatus.VERIFIED, entity.getStatus());
        assertNotNull(entity.getVerifiedAt());
        verify(otpRepository).save(entity);
    }

    @Test
    @DisplayName("Verify OTP: Rejects incorrect OTP and increments attempt count")
    void testVerifyOtpIncorrect() {
        String hashed = passwordEncoder.encode("583214");

        OtpVerification entity = OtpVerification.builder()
                .id(1L)
                .verificationId("v_test123")
                .otpHash(hashed)
                .status(OtpStatus.PENDING)
                .attemptCount(0)
                .createdAt(Instant.now())
                .expiresAt(Instant.now().plus(Duration.ofMinutes(5)))
                .build();

        when(otpRepository.findByVerificationId("v_test123")).thenReturn(Optional.of(entity));

        VerifyOtpRequest verifyReq = VerifyOtpRequest.builder()
                .verificationId("v_test123")
                .otp("000000") // Wrong OTP
                .build();

        OtpException ex = assertThrows(OtpException.class, () -> otpService.verifyOtp(verifyReq));
        assertTrue(ex.getMessage().contains("Invalid OTP"));
        assertEquals(4, ex.getRemainingAttempts());
        assertEquals(1, entity.getAttemptCount());
    }

    @Test
    @DisplayName("Verify OTP: Locks account session after 5 failed attempts")
    void testVerifyOtpLocksAfter5Attempts() {
        String hashed = passwordEncoder.encode("583214");

        OtpVerification entity = OtpVerification.builder()
                .id(1L)
                .verificationId("v_test123")
                .otpHash(hashed)
                .status(OtpStatus.PENDING)
                .attemptCount(4) // 4 prior failed attempts
                .createdAt(Instant.now())
                .expiresAt(Instant.now().plus(Duration.ofMinutes(5)))
                .build();

        when(otpRepository.findByVerificationId("v_test123")).thenReturn(Optional.of(entity));

        VerifyOtpRequest verifyReq = VerifyOtpRequest.builder()
                .verificationId("v_test123")
                .otp("999999")
                .build();

        OtpException ex = assertThrows(OtpException.class, () -> otpService.verifyOtp(verifyReq));
        assertTrue(ex.getMessage().contains("Too many incorrect attempts"));
        assertEquals(OtpStatus.LOCKED, entity.getStatus());
        assertEquals(5, entity.getAttemptCount());
    }

    @Test
    @DisplayName("Verify OTP: Anti-reuse prevents using already verified OTP")
    void testVerifyOtpCannotReuse() {
        OtpVerification entity = OtpVerification.builder()
                .id(1L)
                .verificationId("v_test123")
                .otpHash(passwordEncoder.encode("583214"))
                .status(OtpStatus.VERIFIED) // Already used
                .build();

        when(otpRepository.findByVerificationId("v_test123")).thenReturn(Optional.of(entity));

        VerifyOtpRequest verifyReq = VerifyOtpRequest.builder()
                .verificationId("v_test123")
                .otp("583214")
                .build();

        OtpException ex = assertThrows(OtpException.class, () -> otpService.verifyOtp(verifyReq));
        assertEquals("OTP has already been used.", ex.getMessage());
    }

    @Test
    @DisplayName("Verify OTP: Rejects expired OTP code")
    void testVerifyOtpExpired() {
        OtpVerification entity = OtpVerification.builder()
                .id(1L)
                .verificationId("v_test123")
                .otpHash(passwordEncoder.encode("583214"))
                .status(OtpStatus.PENDING)
                .expiresAt(Instant.now().minus(Duration.ofSeconds(10))) // Expired
                .build();

        when(otpRepository.findByVerificationId("v_test123")).thenReturn(Optional.of(entity));

        VerifyOtpRequest verifyReq = VerifyOtpRequest.builder()
                .verificationId("v_test123")
                .otp("583214")
                .build();

        OtpException ex = assertThrows(OtpException.class, () -> otpService.verifyOtp(verifyReq));
        assertEquals("OTP expired. Please request a new OTP.", ex.getMessage());
        assertEquals(OtpStatus.EXPIRED, entity.getStatus());
    }

    @Test
    @DisplayName("Resend OTP: Invalidates prior OTP and issues fresh OTP")
    void testResendOtpSuccess() {
        OtpVerification oldEntity = OtpVerification.builder()
                .id(1L)
                .verificationId("v_old123")
                .email("user@example.com")
                .phone("+919876543210")
                .status(OtpStatus.PENDING)
                .createdAt(Instant.now().minus(Duration.ofSeconds(70))) // 70s ago (beyond 60s cooldown)
                .build();

        when(otpRepository.findByVerificationId("v_old123")).thenReturn(Optional.of(oldEntity));
        when(emailService.sendOtpEmail(anyString(), anyString(), any())).thenReturn(true);
        when(smsService.sendOtpSms(anyString(), anyString())).thenReturn(true);

        ResendOtpRequest resendReq = ResendOtpRequest.builder()
                .verificationId("v_old123")
                .build();

        OtpResponse res = otpService.resendOtp(resendReq);

        assertTrue(res.isSuccess());
        assertEquals(OtpStatus.EXPIRED, oldEntity.getStatus());
        assertNotEquals("v_old123", res.getVerificationId());
    }
}
