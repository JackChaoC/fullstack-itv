package com.portal.market.service;

import com.portal.market.config.CacheConfig;
import com.portal.market.exception.BadRequestException;
import com.portal.market.model.PropertyFilterRequestDto;
import com.portal.market.model.PropertyResponseDto;
import com.portal.market.repository.PropertyRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class PropertyService {

    private final PropertyRepository propertyRepository;

    public PropertyService(PropertyRepository propertyRepository) {
        this.propertyRepository = propertyRepository;
    }

    public int countAll() {
        return propertyRepository.count();
    }

    @Cacheable(value = CacheConfig.PROPERTIES_CACHE, key = "#filter.toString()")
    public List<PropertyResponseDto> getFilteredProperties(PropertyFilterRequestDto filter) {
        validateFilterRanges(filter);
        return propertyRepository.findProperties(filter);
    }

    public String exportCsv(PropertyFilterRequestDto filter) {
        List<PropertyResponseDto> rows = getFilteredProperties(filter);
        StringBuilder sb = new StringBuilder();
        sb.append("id,square_footage,bedrooms,bathrooms,year_built,lot_size,distance_to_city_center,school_rating,price,price_per_sqft\n");
        for (PropertyResponseDto p : rows) {
            sb.append(p.id()).append(',')
                    .append(formatNum(p.squareFootage())).append(',')
                    .append(p.bedrooms()).append(',')
                    .append(formatNum(p.bathrooms())).append(',')
                    .append(p.yearBuilt()).append(',')
                    .append(formatNum(p.lotSize())).append(',')
                    .append(formatNum(p.distanceToCityCenter())).append(',')
                    .append(formatNum(p.schoolRating())).append(',')
                    .append(formatNum(p.price())).append(',')
                    .append(round2(p.pricePerSqft()))
                    .append('\n');
        }
        return sb.toString();
    }

    public void validateFilterRanges(PropertyFilterRequestDto f) {
        if (f.minPrice() != null && f.maxPrice() != null && f.minPrice() > f.maxPrice()) {
            throw new BadRequestException("minPrice cannot be greater than maxPrice");
        }
        if (f.minSqft() != null && f.maxSqft() != null && f.minSqft() > f.maxSqft()) {
            throw new BadRequestException("minSqft cannot be greater than maxSqft");
        }
        if (f.minYearBuilt() != null && f.maxYearBuilt() != null && f.minYearBuilt() > f.maxYearBuilt()) {
            throw new BadRequestException("minYearBuilt cannot be greater than maxYearBuilt");
        }
    }

    private double round2(double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    private String formatNum(double value) {
        if (value == Math.floor(value) && !Double.isInfinite(value)) {
            return String.valueOf((long) value);
        }
        return String.valueOf(value);
    }
}
