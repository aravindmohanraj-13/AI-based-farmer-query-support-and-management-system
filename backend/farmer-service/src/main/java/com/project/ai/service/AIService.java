package com.project.ai.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@Service
public class AIService {

    private final RestTemplate restTemplate;

    @Value("${app.ai.service-url}")
    private String aiServiceUrl;

    public AIService(RestTemplateBuilder restTemplateBuilder) {
        this.restTemplate = restTemplateBuilder.build();
    }

    public Map<String, Object> getMLPrediction(Map<String, Object> requestData) {
        String url = aiServiceUrl + "/api/predict";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestData, headers);

        try {
            return restTemplate.postForObject(url, entity, Map.class);
        } catch (Exception e) {
            return Map.of("success", false, "message", "Failed to contact AI service: " + e.getMessage());
        }
    }

    public Map<String, Object> getRecommendation(Map<String, Object> requestData) {
        // Combined prediction and recommendation
        return getMLPrediction(requestData);
    }
}
