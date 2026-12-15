package com.portal.market.model;

import java.util.List;

public record WhatIfResponse(
        HouseFeaturesDto baseProperty,
        double basePredictedPrice,
        List<ScenarioResult> scenarios
) {
    public record ScenarioResult(
            String label,
            HouseFeaturesDto features,
            double predictedPrice,
            double priceDelta,
            double percentageDelta
    ) {}
}
