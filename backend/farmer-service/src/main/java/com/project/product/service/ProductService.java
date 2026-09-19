package com.project.product.service;

import com.project.dto.ProductDTO;
import com.project.product.entity.Product;
import com.project.repository.ProductRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    public Product getProductById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found with id: " + id));
    }

    public List<Product> getProductsBySellerId(Long sellerId) {
        return productRepository.findBySellerId(sellerId);
    }

    public Product createProduct(ProductDTO dto) {
        Product product = Product.builder()
                .name(dto.getName())
                .category(dto.getCategory())
                .price(dto.getPrice())
                .quantity(dto.getQuantity())
                .unit(dto.getUnit())
                .image(dto.getImage())
                .description(dto.getDescription())
                .location(dto.getLocation())
                .phone(dto.getPhone())
                .whatsapp(dto.getWhatsapp())
                .sellerId(dto.getSellerId())
                .sellerName(dto.getSellerName())
                .build();
        return productRepository.save(product);
    }

    public Product updateProduct(Long id, ProductDTO dto) {
        Product product = getProductById(id);
        product.setName(dto.getName());
        product.setCategory(dto.getCategory());
        product.setPrice(dto.getPrice());
        product.setQuantity(dto.getQuantity());
        product.setUnit(dto.getUnit());
        if (dto.getImage() != null) {
            product.setImage(dto.getImage());
        }
        product.setDescription(dto.getDescription());
        product.setLocation(dto.getLocation());
        product.setPhone(dto.getPhone());
        product.setWhatsapp(dto.getWhatsapp());
        return productRepository.save(product);
    }

    public void deleteProduct(Long id) {
        Product product = getProductById(id);
        productRepository.delete(product);
    }
}
