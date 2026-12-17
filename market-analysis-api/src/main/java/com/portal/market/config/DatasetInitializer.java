package com.portal.market.config;

import com.portal.market.model.PropertyResponseDto;
import com.portal.market.repository.PropertyRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

@Component
public class DatasetInitializer {

    private static final Logger log = LoggerFactory.getLogger(DatasetInitializer.class);

    private final PropertyRepository propertyRepository;
    private final ResourceLoader resourceLoader;
    private final AppProperties appProperties;

    public DatasetInitializer(
            PropertyRepository propertyRepository,
            ResourceLoader resourceLoader,
            AppProperties appProperties
    ) {
        this.propertyRepository = propertyRepository;
        this.resourceLoader = resourceLoader;
        this.appProperties = appProperties;
    }

    @PostConstruct
    public void initDatabase() {
        int existingCount = propertyRepository.count();
        if (existingCount > 0) {
            log.info("MySQL market_db.properties already contains {} records; skipping seed", existingCount);
            return;
        }

        List<PropertyResponseDto> seedRecords = readSeedCsv();
        propertyRepository.saveAll(seedRecords);
        log.info("Seeded {} housing records into MySQL market_db.properties", seedRecords.size());
    }

    private List<PropertyResponseDto> readSeedCsv() {
        String path = appProperties.dataset() != null && appProperties.dataset().path() != null
                ? appProperties.dataset().path()
                : "classpath:data/housing_dataset.csv";

        Resource resource = resourceLoader.getResource(path);
        List<PropertyResponseDto> loaded = new ArrayList<>();

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
            String line = reader.readLine();
            if (line == null) {
                throw new IllegalStateException("Dataset CSV is empty: " + path);
            }
            while ((line = reader.readLine()) != null) {
                if (line.isBlank()) {
                    continue;
                }
                String[] cols = line.split(",");
                if (cols.length < 9) {
                    throw new IllegalStateException("Invalid CSV row (expected 9 columns): " + line);
                }
                loaded.add(new PropertyResponseDto(
                        Integer.parseInt(cols[0].trim()),
                        Double.parseDouble(cols[1].trim()),
                        Integer.parseInt(cols[2].trim()),
                        Double.parseDouble(cols[3].trim()),
                        Integer.parseInt(cols[4].trim()),
                        Double.parseDouble(cols[5].trim()),
                        Double.parseDouble(cols[6].trim()),
                        Double.parseDouble(cols[7].trim()),
                        Double.parseDouble(cols[8].trim())
                ));
            }
        } catch (IOException e) {
            throw new IllegalStateException("Failed to load housing dataset from " + path, e);
        }
        return loaded;
    }
}
