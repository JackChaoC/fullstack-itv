package com.portal.market.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record HouseFeaturesDto(
        @NotNull(message = "square_footage is required")
        @Positive(message = "square_footage must be > 0")
        @JsonProperty("square_footage")
        Double squareFootage,

        @NotNull(message = "bedrooms is required")
        @Min(value = 0, message = "bedrooms must be >= 0")
        Integer bedrooms,

        @NotNull(message = "bathrooms is required")
        @DecimalMin(value = "0.0", message = "bathrooms must be >= 0")
        Double bathrooms,

        @NotNull(message = "year_built is required")
        @Min(value = 1800, message = "year_built must be >= 1800")
        @Max(value = 2100, message = "year_built must be <= 2100")
        @JsonProperty("year_built")
        Integer yearBuilt,

        @NotNull(message = "lot_size is required")
        @Positive(message = "lot_size must be > 0")
        @JsonProperty("lot_size")
        Double lotSize,

        @NotNull(message = "distance_to_city_center is required")
        @DecimalMin(value = "0.0", message = "distance_to_city_center must be >= 0")
        @JsonProperty("distance_to_city_center")
        Double distanceToCityCenter,

        @NotNull(message = "school_rating is required")
        @DecimalMin(value = "0.0", message = "school_rating must be >= 0")
        @DecimalMax(value = "10.0", message = "school_rating must be <= 10")
        @JsonProperty("school_rating")
        Double schoolRating
) {
}
