package com.portal.market.model;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record WhatIfRequest(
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
            Double squareFootage,
            Integer bedrooms,
            Double bathrooms,
            Integer yearBuilt,
            Double lotSize,
            Double distanceToCityCenter,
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
