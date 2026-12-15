package com.portal.market.model;

import java.util.List;

public record BatchPredictionResponse(List<Double> predictions) {}
