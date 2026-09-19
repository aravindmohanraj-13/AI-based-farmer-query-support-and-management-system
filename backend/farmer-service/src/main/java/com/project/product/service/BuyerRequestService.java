package com.project.product.service;

import com.project.dto.BuyerRequestDTO;
import com.project.product.entity.BuyerRequest;
import com.project.repository.BuyerRequestRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class BuyerRequestService {

    private final BuyerRequestRepository buyerRequestRepository;

    public BuyerRequestService(BuyerRequestRepository buyerRequestRepository) {
        this.buyerRequestRepository = buyerRequestRepository;
    }

    public BuyerRequest createRequest(BuyerRequestDTO dto) {
        BuyerRequest request = BuyerRequest.builder()
                .buyerId(dto.getBuyerId())
                .buyerName(dto.getBuyerName())
                .cropName(dto.getCropName())
                .quantity(dto.getQuantity())
                .targetPrice(dto.getTargetPrice())
                .phone(dto.getPhone())
                .status("PENDING")
                .build();
        return buyerRequestRepository.save(request);
    }

    public List<BuyerRequest> getAllRequests() {
        return buyerRequestRepository.findAll();
    }

    public List<BuyerRequest> getRequestsByBuyerId(Long buyerId) {
        return buyerRequestRepository.findByBuyerId(buyerId);
    }
}
