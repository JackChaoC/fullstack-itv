package com.portal.market.model;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;

public record PropertyFilterRequestDto(
        @DecimalMin(value = "0.0", message = "minPrice must be >= 0") Double minPrice,
        @DecimalMin(value = "0.0", message = "maxPrice must be >= 0") Double maxPrice,
        @Min(value = 0, message = "bedrooms must be >= 0") Integer bedrooms,
        @Positive(message = "minSqft must be > 0") Double minSqft,
        @Positive(message = "maxSqft must be > 0") Double maxSqft,
        @DecimalMin(value = "0.0", message = "minSchoolRating must be >= 0")
        @DecimalMax(value = "10.0", message = "minSchoolRating must be <= 10") Double minSchoolRating,
        @Min(value = 1800, message = "minYearBuilt must be >= 1800") Integer minYearBuilt,
        @Max(value = 2100, message = "maxYearBuilt must be <= 2100") Integer maxYearBuilt,
        String sortBy,
        String sortDir,
        @Min(value = 0, message = "page must be >= 0") Integer page,
        @Min(value = 1, message = "size must be >= 1") Integer size
) {
    public static PropertyFilterRequestDto empty() {
        return new PropertyFilterRequestDto(null, null, null, null, null, null, null, null, null, null, null, null);
    }

    public String normalizedSortBy() {
        return (sortBy == null || sortBy.isBlank()) ? "id" : sortBy.trim();
    }

    public String normalizedSortDir() {
        return "desc".equalsIgnoreCase(sortDir) ? "desc" : "asc";
    }
}
