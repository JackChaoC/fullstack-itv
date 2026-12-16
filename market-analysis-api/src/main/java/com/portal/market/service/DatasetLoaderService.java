package com.portal.market.service;

import com.portal.market.config.AppProperties;
import com.portal.market.model.PropertyRecord;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

@Service
public class DatasetLoaderService {

    private static final Logger log = LoggerFactory.getLogger(DatasetLoaderService.class);

    private static final String CREATE_TABLE_SQL = """
            CREATE TABLE IF NOT EXISTS properties (
                id INT PRIMARY KEY,
                square_footage DOUBLE NOT NULL,
                bedrooms INT NOT NULL,
                bathrooms DOUBLE NOT NULL,
                year_built INT NOT NULL,
                lot_size DOUBLE NOT NULL,
                distance_to_city_center DOUBLE NOT NULL,
                school_rating DOUBLE NOT NULL,
                price DOUBLE NOT NULL
            )
            """;

    private final JdbcTemplate jdbcTemplate;
    private final ResourceLoader resourceLoader;
    private final AppProperties appProperties;

    public DatasetLoaderService(
            JdbcTemplate jdbcTemplate,
            ResourceLoader resourceLoader,
            AppProperties appProperties
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.resourceLoader = resourceLoader;
        this.appProperties = appProperties;
    }

    @PostConstruct
    public void initDatabase() {
        jdbcTemplate.execute(CREATE_TABLE_SQL);

        Integer existingCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM properties", Integer.class);
        if (existingCount != null && existingCount > 0) {
            log.info("MySQL market_db.properties already contains {} records; skipping seed", existingCount);
            return;
        }

        List<PropertyRecord> seedRecords = readSeedCsv();
        String insertSql = """
                INSERT INTO properties (
                    id, square_footage, bedrooms, bathrooms, year_built,
                    lot_size, distance_to_city_center, school_rating, price
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;

        jdbcTemplate.batchUpdate(
                insertSql,
                seedRecords,
                seedRecords.size(),
                (ps, record) -> {
                    ps.setInt(1, record.id());
                    ps.setDouble(2, record.squareFootage());
                    ps.setInt(3, record.bedrooms());
                    ps.setDouble(4, record.bathrooms());
                    ps.setInt(5, record.yearBuilt());
                    ps.setDouble(6, record.lotSize());
                    ps.setDouble(7, record.distanceToCityCenter());
                    ps.setDouble(8, record.schoolRating());
                    ps.setDouble(9, record.price());
                }
        );
        log.info("Seeded {} housing records into MySQL market_db.properties", seedRecords.size());
    }

    public List<PropertyRecord> getAllProperties() {
        return jdbcTemplate.query(
                """
                SELECT id, square_footage, bedrooms, bathrooms, year_built,
                       lot_size, distance_to_city_center, school_rating, price
                FROM properties
                ORDER BY id ASC
                """,
                (rs, rowNum) -> new PropertyRecord(
                        rs.getInt("id"),
                        rs.getDouble("square_footage"),
                        rs.getInt("bedrooms"),
                        rs.getDouble("bathrooms"),
                        rs.getInt("year_built"),
                        rs.getDouble("lot_size"),
                        rs.getDouble("distance_to_city_center"),
                        rs.getDouble("school_rating"),
                        rs.getDouble("price")
                )
        );
    }

    private List<PropertyRecord> readSeedCsv() {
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
        return loaded;
    }
}
