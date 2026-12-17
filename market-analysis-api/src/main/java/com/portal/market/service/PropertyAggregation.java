package com.portal.market.service;

import com.portal.market.config.CacheConfig;
import com.portal.market.model.MarketSummaryResponse;
import com.portal.market.model.PropertyFilter;
import com.portal.market.repository.PropertyRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

@Service
public class PropertyAggregation {

    private final PropertyListService propertyListService;
    private final PropertyRepository propertyRepository;

    public PropertyAggregation(
            PropertyListService propertyListService,
            PropertyRepository propertyRepository
    ) {
        this.propertyListService = propertyListService;
        this.propertyRepository = propertyRepository;
    }

    @Cacheable(value = CacheConfig.MARKET_SUMMARY_CACHE, key = "#filter.toString()")
    public MarketSummaryResponse getMarketSummary(PropertyFilter filter) {
        propertyListService.validateFilterRanges(filter);
        return propertyRepository.aggregateProperties(filter);
    }
}
