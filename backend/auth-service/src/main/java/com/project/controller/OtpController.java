package com.project.controller;

import com.project.dto.OtpResponse;
import com.project.dto.ResendOtpRequest;
import com.project.dto.SendOtpRequest;
import com.project.dto.VerifyOtpRequest;
import com.project.service.OtpService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*", allowedHeaders = "*")
public class OtpController {

    private final OtpService otpService;

    public OtpController(OtpService otpService) {
        this.otpService = otpService;
    }

    /**
     * POST /api/auth/send-otp
     * Generate secure OTP and dispatch to user's Email (SMTP) and/or Phone (SMS API)
     */
    @PostMapping("/send-otp")
    public ResponseEntity<OtpResponse> sendOtp(@Valid @RequestBody SendOtpRequest request) {
        OtpResponse response = otpService.sendOtp(request);
        return ResponseEntity.ok(response);
    }

    /**
     * POST /api/auth/verify-otp
     * Validate user-entered 6-digit OTP against BCrypt hash in database
     */
    @PostMapping("/verify-otp")
    public ResponseEntity<OtpResponse> verifyOtp(@Valid @RequestBody VerifyOtpRequest request) {
        OtpResponse response = otpService.verifyOtp(request);
        return ResponseEntity.ok(response);
    }

    /**
     * POST /api/auth/resend-otp
     * Invalidate prior OTP and dispatch a fresh OTP with rate limit checks
     */
    @PostMapping("/resend-otp")
    public ResponseEntity<OtpResponse> resendOtp(@Valid @RequestBody ResendOtpRequest request) {
        OtpResponse response = otpService.resendOtp(request);
        return ResponseEntity.ok(response);
    }
}
