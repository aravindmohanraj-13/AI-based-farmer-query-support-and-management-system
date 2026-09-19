package com.project.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.project.auth.AuthServiceApplication;
import com.project.dto.OtpResponse;
import com.project.dto.ResendOtpRequest;
import com.project.dto.SendOtpRequest;
import com.project.dto.VerifyOtpRequest;
import com.project.security.JwtUtil;
import com.project.service.OtpService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(classes = AuthServiceApplication.class)
@AutoConfigureMockMvc
public class OtpControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private OtpService otpService;

    @MockBean
    private JwtUtil jwtUtil;

    @Test
    @DisplayName("POST /api/auth/send-otp: Successfully dispatches OTP")
    void testSendOtpEndpoint() throws Exception {
        SendOtpRequest request = SendOtpRequest.builder()
                .email("farmer@example.com")
                .phone("+919876543210")
                .name("Karthick")
                .build();

        OtpResponse mockResponse = OtpResponse.builder()
                .success(true)
                .verificationId("v_test123")
                .message("OTP sent successfully.")
                .emailSent(true)
                .smsSent(true)
                .maskedEmail("f****r@example.com")
                .maskedPhone("+91 ******3210")
                .resendCooldownSeconds(60)
                .build();

        when(otpService.sendOtp(any(SendOtpRequest.class))).thenReturn(mockResponse);

        mockMvc.perform(post("/api/auth/send-otp")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.verificationId").value("v_test123"))
                .andExpect(jsonPath("$.emailSent").value(true))
                .andExpect(jsonPath("$.smsSent").value(true))
                .andExpect(jsonPath("$.maskedEmail").value("f****r@example.com"));
    }

    @Test
    @DisplayName("POST /api/auth/verify-otp: Successfully verifies 6-digit OTP")
    void testVerifyOtpEndpoint() throws Exception {
        VerifyOtpRequest request = VerifyOtpRequest.builder()
                .verificationId("v_test123")
                .otp("583214")
                .build();

        OtpResponse mockResponse = OtpResponse.builder()
                .success(true)
                .verificationId("v_test123")
                .message("OTP verified successfully.")
                .build();

        when(otpService.verifyOtp(any(VerifyOtpRequest.class))).thenReturn(mockResponse);

        mockMvc.perform(post("/api/auth/verify-otp")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("OTP verified successfully."));
    }

    @Test
    @DisplayName("POST /api/auth/resend-otp: Resends fresh OTP")
    void testResendOtpEndpoint() throws Exception {
        ResendOtpRequest request = ResendOtpRequest.builder()
                .verificationId("v_test123")
                .build();

        OtpResponse mockResponse = OtpResponse.builder()
                .success(true)
                .verificationId("v_new456")
                .message("OTP sent successfully.")
                .resendCooldownSeconds(60)
                .build();

        when(otpService.resendOtp(any(ResendOtpRequest.class))).thenReturn(mockResponse);

        mockMvc.perform(post("/api/auth/resend-otp")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.verificationId").value("v_new456"));
    }
}
