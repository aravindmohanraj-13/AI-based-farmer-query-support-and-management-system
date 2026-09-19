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
public class ProductDTO {
    private Long id;

    @NotBlank(message = "Product name is required")
    private String name;

    @NotBlank(message = "Category is required")
    private String category;

    @NotNull(message = "Price is required")
    private Double price;

    @NotBlank(message = "Quantity is required")
    private String quantity;

    @NotBlank(message = "Unit is required")
    private String unit;

    private String image;
    private String description;
    private String location;
    private String phone;
    private String whatsapp;
    private Long sellerId;
    private String sellerName;
}
