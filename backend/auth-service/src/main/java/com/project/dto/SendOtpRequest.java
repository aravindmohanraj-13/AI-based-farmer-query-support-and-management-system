package com.project.dto;

import jakarta.validation.constraints.Email;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SendOtpRequest {

    private String name;

    @Email(message = "Invalid email format")
    private String email;

    private String phone;

    private String purpose; // REGISTRATION, LOGIN, PASSWORD_RESET
}
