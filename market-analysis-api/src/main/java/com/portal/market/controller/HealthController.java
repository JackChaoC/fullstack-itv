package com.portal.market.controller;

import com.portal.market.service.PropertyService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
public class HealthController {

    private final PropertyService propertyService;

    public HealthController(PropertyService propertyService) {
        this.propertyService = propertyService;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of(
                "status", "UP",
                "service", "market-analysis-api",
                "datasetRecords", propertyService.countAll(),
                "timestamp", Instant.now().toString()
        );
    }
}
