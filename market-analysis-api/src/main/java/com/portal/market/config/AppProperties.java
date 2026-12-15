package com.portal.market.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        MlModel mlModel,
        Cors cors,
        Dataset dataset
) {
    public record MlModel(
            String url,
            int connectTimeoutMs,
            int readTimeoutMs
    ) {}

    public record Cors(
            List<String> allowedOrigins
    ) {}

    public record Dataset(
            String path
    ) {}
}
