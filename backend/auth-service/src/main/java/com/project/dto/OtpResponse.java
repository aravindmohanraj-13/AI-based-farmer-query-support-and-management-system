package com.project.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class OtpResponse {

    private boolean success;
    private String verificationId;
    private String message;
    private Boolean emailSent;
    private Boolean smsSent;
    private String maskedEmail;
    private String maskedPhone;
    private Integer remainingAttempts;
    private Integer resendCooldownSeconds;
}
