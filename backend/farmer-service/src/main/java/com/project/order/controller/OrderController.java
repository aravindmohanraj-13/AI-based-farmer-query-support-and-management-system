package com.project.order.controller;

import com.project.dto.OrderDTO;
import com.project.order.entity.Order;
import com.project.order.service.OrderService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/orders")
@CrossOrigin
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping
    public ResponseEntity<List<Order>> getAllOrders(HttpServletRequest request) {
        String role = (String) request.getAttribute("role");
        Long userId = (Long) request.getAttribute("userId");
        if ("BUYER".equalsIgnoreCase(role)) {
            return ResponseEntity.ok(orderService.getOrdersByBuyerId(userId));
        }
        return ResponseEntity.ok(orderService.getAllOrders());
    }

    @PostMapping
    public ResponseEntity<Order> createOrder(@Valid @RequestBody OrderDTO dto, HttpServletRequest request) {
        Long buyerId = (Long) request.getAttribute("userId");
        String buyerEmail = (String) request.getAttribute("email");
        if (dto.getBuyerId() == null && buyerId != null) {
            dto.setBuyerId(buyerId);
        }
        if (dto.getBuyerName() == null && buyerEmail != null) {
            dto.setBuyerName(buyerEmail.split("@")[0]);
        }
        return ResponseEntity.ok(orderService.createOrder(dto));
    }
}
