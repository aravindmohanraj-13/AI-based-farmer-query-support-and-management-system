package com.project.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BuyerRequestDTO {
    private Long id;
    private Long buyerId;
    private String buyerName;

    @NotBlank(message = "Crop name is required")
    private String cropName;

    @NotBlank(message = "Quantity is required")
    private String quantity;

    @NotNull(message = "Target price is required")
    private Double targetPrice;

    @NotBlank(message = "Phone number is required")
    private String phone;

    private String status;
}
