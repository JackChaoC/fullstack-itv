package com.portal.market.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.time.Duration;

@Configuration
public class RestClientConfig {

    @Bean
    public RestClient mlModelRestClient(AppProperties appProperties) {
        AppProperties.MlModel mlModel = appProperties.mlModel();
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofMillis(mlModel.connectTimeoutMs()));
        requestFactory.setReadTimeout(Duration.ofMillis(mlModel.readTimeoutMs()));

        return RestClient.builder()
                .baseUrl(mlModel.url())
                .requestFactory(requestFactory)
                .build();
    }
}
