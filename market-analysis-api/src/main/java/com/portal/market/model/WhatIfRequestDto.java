package com.portal.market.model;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record WhatIfRequestDto(
        @NotNull(message = "baseProperty is required")
        @Valid
        HouseFeaturesDto baseProperty,

        @NotEmpty(message = "At least one scenario is required")
        @Size(max = 50, message = "Maximum 50 scenarios per request")
        @Valid
        List<ScenarioOverride> scenarios
) {
    public record ScenarioOverride(
            @NotBlank(message = "Scenario label is required")
            String label,
            @JsonProperty("square_footage")
            @JsonAlias("squareFootage")
            Double squareFootage,
            Integer bedrooms,
            Double bathrooms,
            @JsonProperty("year_built")
            @JsonAlias("yearBuilt")
            Integer yearBuilt,
            @JsonProperty("lot_size")
            @JsonAlias("lotSize")
            Double lotSize,
            @JsonProperty("distance_to_city_center")
            @JsonAlias("distanceToCityCenter")
            Double distanceToCityCenter,
            @JsonProperty("school_rating")
            @JsonAlias("schoolRating")
            Double schoolRating
    ) {
        public HouseFeaturesDto applyTo(HouseFeaturesDto base) {
            return new HouseFeaturesDto(
                    squareFootage != null ? squareFootage : base.squareFootage(),
                    bedrooms != null ? bedrooms : base.bedrooms(),
                    bathrooms != null ? bathrooms : base.bathrooms(),
                    yearBuilt != null ? yearBuilt : base.yearBuilt(),
                    lotSize != null ? lotSize : base.lotSize(),
                    distanceToCityCenter != null ? distanceToCityCenter : base.distanceToCityCenter(),
                    schoolRating != null ? schoolRating : base.schoolRating()
            );
        }
    }
}
