package com.project.product.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "buyer_requests")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BuyerRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "buyer_id")
    private Long buyerId;

    @Column(name = "buyer_name")
    private String buyerName;

    @Column(name = "crop_name")
    private String cropName;

    private String quantity;

    @Column(name = "target_price")
    private Double targetPrice;

    private String phone;
    private String status; // PENDING, FULFILLED, CANCELLED
}
