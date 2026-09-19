package com.project.farmer;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

@SpringBootApplication(scanBasePackages = {
        "com.project.farmer",
        "com.project.product",
        "com.project.order",
        "com.project.security",
        "com.project.config",
        "com.project.exception",
        "com.project.ai"
})
@EnableJpaRepositories(basePackages = {"com.project.repository"})
@EntityScan(basePackages = {
        "com.project.farmer.entity",
        "com.project.product.entity",
        "com.project.order.entity"
})
public class FarmerServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(FarmerServiceApplication.class, args);
    }
}
