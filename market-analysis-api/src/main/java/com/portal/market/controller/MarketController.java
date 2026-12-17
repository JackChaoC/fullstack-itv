package com.portal.market.controller;

import com.github.benmanes.caffeine.cache.stats.CacheStats;
import com.portal.market.config.CacheConfig;
import com.portal.market.model.MarketSummaryResponseDto;
import com.portal.market.model.PropertyFilterRequestDto;
import com.portal.market.model.PropertyResponseDto;
import com.portal.market.model.WhatIfRequestDto;
import com.portal.market.model.WhatIfResponseDto;
import com.portal.market.service.PropertyAggregation;
import com.portal.market.service.PropertyService;
import com.portal.market.service.WhatIfService;
import jakarta.validation.Valid;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.caffeine.CaffeineCache;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/market")
@Validated
public class MarketController {

    private final PropertyService propertyService;
    private final PropertyAggregation propertyAggregation;
    private final WhatIfService whatIfService;
    private final CacheManager cacheManager;

    public MarketController(
            PropertyService propertyService,
            PropertyAggregation propertyAggregation,
            WhatIfService whatIfService,
            CacheManager cacheManager
    ) {
        this.propertyService = propertyService;
        this.propertyAggregation = propertyAggregation;
        this.whatIfService = whatIfService;
        this.cacheManager = cacheManager;
    }

    @GetMapping("/properties")
    public ResponseEntity<List<PropertyResponseDto>> getProperties(@Valid @ModelAttribute PropertyFilterRequestDto filter) {
        PropertyFilterRequestDto effective = filter != null ? filter : PropertyFilterRequestDto.empty();
        List<PropertyResponseDto> properties = propertyService.getFilteredProperties(effective);
        return ResponseEntity.ok()
                .headers(buildCacheHeaders(CacheConfig.PROPERTIES_CACHE))
                .body(properties);
    }

    @GetMapping("/summary")
    public ResponseEntity<MarketSummaryResponseDto> getSummary(@Valid @ModelAttribute PropertyFilterRequestDto filter) {
        PropertyFilterRequestDto effective = filter != null ? filter : PropertyFilterRequestDto.empty();
        MarketSummaryResponseDto summary = propertyAggregation.getMarketSummary(effective);
        return ResponseEntity.ok()
                .headers(buildCacheHeaders(CacheConfig.MARKET_SUMMARY_CACHE))
                .body(summary);
    }

    @PostMapping("/what-if")
    public ResponseEntity<WhatIfResponseDto> runWhatIf(@Valid @RequestBody WhatIfRequestDto request) {
        return ResponseEntity.ok(whatIfService.analyze(request));
    }

    @GetMapping(value = "/export/csv", produces = "text/csv")
    public ResponseEntity<String> exportCsv(@Valid @ModelAttribute PropertyFilterRequestDto filter) {
        PropertyFilterRequestDto effective = filter != null ? filter : PropertyFilterRequestDto.empty();
        String csv = propertyService.exportCsv(effective);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"housing_market_export.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(csv);
    }

    @GetMapping("/cache/stats")
    public ResponseEntity<Map<String, Object>> getCacheStats() {
        Map<String, Object> statsMap = new LinkedHashMap<>();
        for (String name : cacheManager.getCacheNames()) {
            Cache cache = cacheManager.getCache(name);
            if (cache instanceof CaffeineCache caffeineCache) {
                CacheStats stats = caffeineCache.getNativeCache().stats();
                statsMap.put(name, Map.of(
                        "estimatedSize", caffeineCache.getNativeCache().estimatedSize(),
                        "hitCount", stats.hitCount(),
                        "missCount", stats.missCount(),
                        "hitRate", stats.hitRate()
                ));
            }
        }
        return ResponseEntity.ok(statsMap);
    }

    private HttpHeaders buildCacheHeaders(String cacheName) {
        HttpHeaders headers = new HttpHeaders();
        headers.set("X-Cache-Name", cacheName);
        Cache cache = cacheManager.getCache(cacheName);
        if (cache instanceof CaffeineCache caffeineCache) {
            CacheStats stats = caffeineCache.getNativeCache().stats();
            headers.set("X-Cache-Hit-Count", String.valueOf(stats.hitCount()));
            headers.set("X-Cache-Miss-Count", String.valueOf(stats.missCount()));
        }
        return headers;
    }
}
