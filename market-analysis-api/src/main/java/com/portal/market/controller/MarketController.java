package com.portal.market.controller;

import com.github.benmanes.caffeine.cache.stats.CacheStats;
import com.portal.market.config.CacheConfig;
import com.portal.market.model.MarketSummaryResponse;
import com.portal.market.model.PropertyFilter;
import com.portal.market.model.PropertyRecord;
import com.portal.market.model.WhatIfRequest;
import com.portal.market.model.WhatIfResponse;
import com.portal.market.service.PropertyAggregation;
import com.portal.market.service.PropertyListService;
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

    private final PropertyListService propertyListService;
    private final PropertyAggregation propertyAggregation;
    private final WhatIfService whatIfService;
    private final CacheManager cacheManager;

    public MarketController(
            PropertyListService propertyListService,
            PropertyAggregation propertyAggregation,
            WhatIfService whatIfService,
            CacheManager cacheManager
    ) {
        this.propertyListService = propertyListService;
        this.propertyAggregation = propertyAggregation;
        this.whatIfService = whatIfService;
        this.cacheManager = cacheManager;
    }

    @GetMapping("/properties")
    public ResponseEntity<List<PropertyRecord>> getProperties(@Valid @ModelAttribute PropertyFilter filter) {
        PropertyFilter effective = filter != null ? filter : PropertyFilter.empty();
        List<PropertyRecord> properties = propertyListService.getFilteredProperties(effective);
        return ResponseEntity.ok()
                .headers(buildCacheHeaders(CacheConfig.PROPERTIES_CACHE))
                .body(properties);
    }

    @GetMapping("/summary")
    public ResponseEntity<MarketSummaryResponse> getSummary(@Valid @ModelAttribute PropertyFilter filter) {
        PropertyFilter effective = filter != null ? filter : PropertyFilter.empty();
        MarketSummaryResponse summary = propertyAggregation.getMarketSummary(effective);
        return ResponseEntity.ok()
                .headers(buildCacheHeaders(CacheConfig.MARKET_SUMMARY_CACHE))
                .body(summary);
    }

    @PostMapping("/what-if")
    public ResponseEntity<WhatIfResponse> runWhatIf(@Valid @RequestBody WhatIfRequest request) {
        return ResponseEntity.ok(whatIfService.analyze(request));
    }

    @GetMapping(value = "/export/csv", produces = "text/csv")
    public ResponseEntity<String> exportCsv(@Valid @ModelAttribute PropertyFilter filter) {
        PropertyFilter effective = filter != null ? filter : PropertyFilter.empty();
        String csv = propertyListService.exportCsv(effective);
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
