package com.portal.market.controller;

import com.portal.market.service.DatasetLoaderService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
public class HealthController {

    private final DatasetLoaderService datasetLoader;

    public HealthController(DatasetLoaderService datasetLoader) {
        this.datasetLoader = datasetLoader;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "market-analysis-api",
                "datasetRecords", datasetLoader.getAllProperties().size(),
                "timestamp", Instant.now().toString()
        ));
    }
}
