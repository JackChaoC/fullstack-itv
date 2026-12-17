package com.portal.market;

import com.portal.market.config.AppProperties;
import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.cache.annotation.EnableCaching;

@SpringBootApplication
@EnableCaching
@MapperScan("com.portal.market.mapper")
@EnableConfigurationProperties(AppProperties.class)
public class MarketAnalysisApiApplication {

    public static void main(String[] args) {
        SpringApplication.run(MarketAnalysisApiApplication.class, args);
    }
}
