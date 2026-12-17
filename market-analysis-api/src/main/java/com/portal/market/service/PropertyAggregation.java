package com.portal.market.service;

import com.portal.market.config.CacheConfig;
import com.portal.market.model.MarketSummaryResponseDto;
import com.portal.market.model.PropertyFilterRequestDto;
import com.portal.market.repository.PropertyRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

@Service
public class PropertyAggregation {

    private final PropertyService propertyService;
    private final PropertyRepository propertyRepository;

    public PropertyAggregation(
            PropertyService propertyService,
            PropertyRepository propertyRepository
    ) {
        this.propertyService = propertyService;
        this.propertyRepository = propertyRepository;
    }

    @Cacheable(value = CacheConfig.MARKET_SUMMARY_CACHE, key = "#filter.toString()")
    public MarketSummaryResponseDto getMarketSummary(PropertyFilterRequestDto filter) {
        propertyService.validateFilterRanges(filter);
        return propertyRepository.aggregateProperties(filter);
    }
}
