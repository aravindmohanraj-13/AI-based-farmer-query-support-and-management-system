
package com.project.auth;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

@SpringBootApplication(scanBasePackages = {
    "com.project.auth",
    "com.project.security",
    "com.project.config",
    "com.project.exception",
    "com.project.service",
    "com.project.controller"
})

@EnableJpaRepositories(basePackages = {
    "com.project.repository"
})

@EntityScan(basePackages = {
    "com.project.auth.entity"
})

public class AuthServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(AuthServiceApplication.class, args);
    }
}
