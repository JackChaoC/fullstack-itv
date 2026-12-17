package com.portal.market.service;

import com.portal.market.exception.UpstreamServiceException;
import com.portal.market.model.BatchPredictionDto;
import com.portal.market.model.HouseFeaturesDto;
import com.portal.market.model.WhatIfRequestDto;
import com.portal.market.model.WhatIfResponseDto;
import com.portal.market.model.WhatIfResponseDto.ScenarioResult;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
public class WhatIfService {

    private final RestClient mlModelRestClient;

    public WhatIfService(RestClient mlModelRestClient) {
        this.mlModelRestClient = mlModelRestClient;
    }

    public WhatIfResponseDto analyze(WhatIfRequestDto request) {
        HouseFeaturesDto base = request.baseProperty();
        List<HouseFeaturesDto> batchPayload = new ArrayList<>(1 + request.scenarios().size());
        batchPayload.add(base);

        List<HouseFeaturesDto> scenarioFeatures = request.scenarios().stream()
                .map(s -> s.applyTo(base))
                .toList();
        batchPayload.addAll(scenarioFeatures);

        BatchPredictionDto response;
        try {
            response = mlModelRestClient.post()
                    .uri("/predict")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(batchPayload)
                    .retrieve()
                    .body(BatchPredictionDto.class);
        } catch (RestClientException ex) {
            throw new UpstreamServiceException("Failed to call ML prediction model service", ex);
        }

        if (response == null || response.predictions() == null
                || response.predictions().size() != batchPayload.size()) {
            throw new UpstreamServiceException("Invalid prediction response from ML model service");
        }

        List<Double> predictions = response.predictions();
        double basePrice = round2(predictions.get(0));

        List<ScenarioResult> results = new ArrayList<>(request.scenarios().size());
        for (int i = 0; i < request.scenarios().size(); i++) {
            String label = request.scenarios().get(i).label();
            HouseFeaturesDto features = scenarioFeatures.get(i);
            double predicted = round2(predictions.get(i + 1));
            double delta = round2(predicted - basePrice);
            double pctDelta = basePrice > 0 ? round2((delta / basePrice) * 100.0) : 0.0;
            results.add(new ScenarioResult(label, features, predicted, delta, pctDelta));
        }

        return new WhatIfResponseDto(base, basePrice, results);
    }

    private double round2(double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }
}
