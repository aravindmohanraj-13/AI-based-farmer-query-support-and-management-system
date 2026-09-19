package com.project.ai.controller;

import com.project.ai.service.AIService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@CrossOrigin
public class AIController {

    private final AIService aiService;

    public AIController(AIService aiService) {
        this.aiService = aiService;
    }

    @PostMapping({"/predict", "/api/ml/predict"})
    public ResponseEntity<Map<String, Object>> predict(@RequestBody Map<String, Object> requestBody) {
        return ResponseEntity.ok(aiService.getMLPrediction(requestBody));
    }

    @PostMapping("/recommend")
    public ResponseEntity<Map<String, Object>> recommend(@RequestBody Map<String, Object> requestBody) {
        return ResponseEntity.ok(aiService.getRecommendation(requestBody));
    }
}
