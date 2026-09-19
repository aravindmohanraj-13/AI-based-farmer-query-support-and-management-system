package com.project.order.service;

import com.project.dto.OrderDTO;
import com.project.order.entity.Order;
import com.project.repository.OrderRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class OrderService {

    private final OrderRepository orderRepository;

    public OrderService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    public Order createOrder(OrderDTO dto) {
        Order order = Order.builder()
                .buyerId(dto.getBuyerId())
                .buyerName(dto.getBuyerName())
                .productId(dto.getProductId())
                .productName(dto.getProductName())
                .quantity(dto.getQuantity())
                .totalPrice(dto.getTotalPrice())
                .status("PENDING")
                .phone(dto.getPhone())
                .shippingAddress(dto.getShippingAddress())
                .build();
        return orderRepository.save(order);
    }

    public List<Order> getOrdersByBuyerId(Long buyerId) {
        return orderRepository.findByBuyerId(buyerId);
    }

    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }
}
