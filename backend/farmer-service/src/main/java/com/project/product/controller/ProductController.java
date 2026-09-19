package com.project.product.controller;

import com.project.dto.BuyerRequestDTO;
import com.project.dto.ProductDTO;
import com.project.product.entity.BuyerRequest;
import com.project.product.entity.Product;
import com.project.product.service.BuyerRequestService;
import com.project.product.service.ProductService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/products")
@CrossOrigin
public class ProductController {

    private final ProductService productService;
    private final BuyerRequestService buyerRequestService;

    public ProductController(ProductService productService, BuyerRequestService buyerRequestService) {
        this.productService = productService;
        this.buyerRequestService = buyerRequestService;
    }

    @GetMapping
    public ResponseEntity<List<Product>> getAllProducts() {
        return ResponseEntity.ok(productService.getAllProducts());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Product> getProductById(@PathVariable Long id) {
        return ResponseEntity.ok(productService.getProductById(id));
    }

    @PostMapping
    public ResponseEntity<Product> createProduct(@Valid @RequestBody ProductDTO dto, HttpServletRequest request) {
        Long sellerId = (Long) request.getAttribute("userId");
        String sellerEmail = (String) request.getAttribute("email");
        if (dto.getSellerId() == null && sellerId != null) {
            dto.setSellerId(sellerId);
        }
        if (dto.getSellerName() == null && sellerEmail != null) {
            dto.setSellerName(sellerEmail.split("@")[0]);
        }
        return ResponseEntity.ok(productService.createProduct(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Product> updateProduct(@PathVariable Long id, @Valid @RequestBody ProductDTO dto) {
        return ResponseEntity.ok(productService.updateProduct(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteProduct(@PathVariable Long id) {
        productService.deleteProduct(id);
        return ResponseEntity.ok(Map.of("message", "Product listing deleted successfully"));
    }

    @GetMapping("/requests")
    public ResponseEntity<List<BuyerRequest>> getAllBuyerRequests() {
        return ResponseEntity.ok(buyerRequestService.getAllRequests());
    }

    @PostMapping("/requests")
    public ResponseEntity<BuyerRequest> createBuyerRequest(@Valid @RequestBody BuyerRequestDTO dto, HttpServletRequest request) {
        Long buyerId = (Long) request.getAttribute("userId");
        String buyerEmail = (String) request.getAttribute("email");
        if (dto.getBuyerId() == null && buyerId != null) {
            dto.setBuyerId(buyerId);
        }
        if (dto.getBuyerName() == null && buyerEmail != null) {
            dto.setBuyerName(buyerEmail.split("@")[0]);
        }
        return ResponseEntity.ok(buyerRequestService.createRequest(dto));
    }
}
