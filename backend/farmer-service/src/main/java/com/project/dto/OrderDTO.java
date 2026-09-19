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
public class OrderDTO {
    private Long id;
    private Long buyerId;
    private String buyerName;

    @NotNull(message = "Product ID is required")
    private Long productId;

    private String productName;

    @NotBlank(message = "Quantity is required")
    private String quantity;

    private Double totalPrice;
    private String status;

    @NotBlank(message = "Phone number is required")
    private String phone;

    @NotBlank(message = "Shipping address is required")
    private String shippingAddress;
}
