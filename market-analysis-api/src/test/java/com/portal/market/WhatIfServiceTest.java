package com.portal.market;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.portal.market.exception.UpstreamServiceException;
import com.portal.market.model.BatchPredictionDto;
import com.portal.market.model.HouseFeaturesDto;
import com.portal.market.model.WhatIfRequestDto;
import com.portal.market.model.WhatIfRequestDto.ScenarioOverride;
import com.portal.market.model.WhatIfResponseDto;
import com.portal.market.service.WhatIfService;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;

import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class WhatIfServiceTest {

    private HttpServer server;
    private WhatIfService whatIfService;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final AtomicInteger statusCode = new AtomicInteger(200);
    private final AtomicReference<String> responseBody = new AtomicReference<>("{}");
    private final AtomicReference<String> lastPath = new AtomicReference<>();

    @BeforeEach
    void setUp() throws Exception {
        server = HttpServer.create(new InetSocketAddress(0), 0);
        server.createContext("/predict", exchange -> {
            lastPath.set(exchange.getRequestURI().getPath());
            byte[] bytes = responseBody.get().getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(statusCode.get(), bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });
        server.start();

        String baseUrl = "http://localhost:" + server.getAddress().getPort();
        whatIfService = new WhatIfService(RestClient.builder().baseUrl(baseUrl).build());
    }

    @AfterEach
    void tearDown() {
        if (server != null) {
            server.stop(0);
        }
    }

    @Test
    void analyzeComputesDeltasFromBatchPrediction() throws Exception {
        HouseFeaturesDto base = new HouseFeaturesDto(1550.0, 3, 2.0, 1997, 6800.0, 4.1, 7.6);
        WhatIfRequestDto request = new WhatIfRequestDto(base, List.of(
                new ScenarioOverride("+400 sqft", 1950.0, null, null, null, null, null, null),
                new ScenarioOverride("Top School", null, null, null, null, null, null, 9.2)
        ));

        statusCode.set(200);
        responseBody.set(objectMapper.writeValueAsString(
                new BatchPredictionDto(List.of(250000.0, 300000.0, 275000.0))
        ));

        WhatIfResponseDto result = whatIfService.analyze(request);
        assertEquals("/predict", lastPath.get());
        assertEquals(250000.0, result.basePredictedPrice());
        assertEquals(2, result.scenarios().size());
        assertEquals(300000.0, result.scenarios().get(0).predictedPrice());
        assertEquals(50000.0, result.scenarios().get(0).priceDelta());
        assertEquals(20.0, result.scenarios().get(0).percentageDelta());
        assertEquals(275000.0, result.scenarios().get(1).predictedPrice());
        assertEquals(10.0, result.scenarios().get(1).percentageDelta());
    }

    @Test
    void analyzeThrowsUpstreamServiceExceptionWhenMlApiFails() {
        HouseFeaturesDto base = new HouseFeaturesDto(1550.0, 3, 2.0, 1997, 6800.0, 4.1, 7.6);
        WhatIfRequestDto request = new WhatIfRequestDto(base, List.of(
                new ScenarioOverride("+1 bedroom", null, 4, null, null, null, null, null)
        ));

        statusCode.set(500);
        responseBody.set("{\"detail\":\"Model error\"}");

        assertThrows(UpstreamServiceException.class, () -> whatIfService.analyze(request));
    }
}
