package com.portal.market.service;

import com.portal.market.config.AppProperties;
import com.portal.market.model.PropertyRecord;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
public class DatasetLoaderService {

    private static final Logger log = LoggerFactory.getLogger(DatasetLoaderService.class);

    private final ResourceLoader resourceLoader;
    private final AppProperties appProperties;
    private List<PropertyRecord> properties = List.of();

    public DatasetLoaderService(ResourceLoader resourceLoader, AppProperties appProperties) {
        this.resourceLoader = resourceLoader;
        this.appProperties = appProperties;
    }

    @PostConstruct
    public void loadDataset() {
        String path = appProperties.dataset() != null && appProperties.dataset().path() != null
                ? appProperties.dataset().path()
                : "classpath:data/housing_dataset.csv";

        Resource resource = resourceLoader.getResource(path);
        List<PropertyRecord> loaded = new ArrayList<>();

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
            String line = reader.readLine(); // skip header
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
                loaded.add(new PropertyRecord(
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

        this.properties = Collections.unmodifiableList(loaded);
        log.info("Loaded {} housing records from {}", this.properties.size(), path);
    }

    public List<PropertyRecord> getAllProperties() {
        return properties;
    }
}
