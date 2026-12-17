package com.portal.market;

import com.portal.market.entity.PropertyEntity;
import com.portal.market.mapper.PropertyMapper;
import com.portal.market.model.PropertyFilterRequestDto;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.autoconfigure.exclude="
                + "org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration,"
                + "org.mybatis.spring.boot.autoconfigure.MybatisAutoConfiguration"
})
@AutoConfigureMockMvc
class MarketControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private PropertyMapper propertyMapper;

    @BeforeEach
    void setUp() throws Exception {
        List<PropertyEntity> entities = new ArrayList<>();
        ClassPathResource resource = new ClassPathResource("data/housing_dataset.csv");
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
            reader.readLine(); // skip header
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isBlank()) {
                    continue;
                }
                String[] cols = line.split(",");
                entities.add(new PropertyEntity(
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
        }
        when(propertyMapper.countAll()).thenReturn(entities.size());

        when(propertyMapper.selectByFilter(any(), any(), any(), any(), any())).thenAnswer(inv -> {
            PropertyFilterRequestDto f = inv.getArgument(0);
            String col = inv.getArgument(1);
            String dir = inv.getArgument(2);
            Integer limit = inv.getArgument(3);
            Integer offset = inv.getArgument(4);

            Comparator<PropertyEntity> comp = switch (col) {
                case "price" -> Comparator.comparingDouble(PropertyEntity::getPrice);
                default -> Comparator.comparingInt(PropertyEntity::getId);
            };
            if ("DESC".equalsIgnoreCase(dir)) {
                comp = comp.reversed();
            }

            var stream = entities.stream()
                    .filter(e -> f == null || (
                            (f.bedrooms() == null || e.getBedrooms().equals(f.bedrooms()))
                                    && (f.minPrice() == null || e.getPrice() >= f.minPrice())
                                    && (f.maxPrice() == null || e.getPrice() <= f.maxPrice())
                    ))
                    .sorted(comp);
            if (offset != null && offset > 0) {
                stream = stream.skip(offset);
            }
            if (limit != null) {
                stream = stream.limit(limit);
            }
            return stream.toList();
        });

        when(propertyMapper.selectSummaryStats(any())).thenAnswer(inv -> {
            var stats = entities.stream().mapToDouble(PropertyEntity::getPrice).summaryStatistics();
            double avgSqft = entities.stream().mapToDouble(PropertyEntity::getSquareFootage).average().orElse(0.0);
            double avgPricePerSqft = entities.stream()
                    .mapToDouble(e -> e.getPrice() / e.getSquareFootage()).average().orElse(0.0);
            double avgSchool = entities.stream().mapToDouble(PropertyEntity::getSchoolRating).average().orElse(0.0);
            return Map.of(
                    "totalCount", entities.size(),
                    "avgPrice", stats.getAverage(),
                    "minPrice", stats.getMin(),
                    "maxPrice", stats.getMax(),
                    "avgSquareFootage", avgSqft,
                    "avgPricePerSqft", avgPricePerSqft,
                    "avgSchoolRating", avgSchool
            );
        });

        when(propertyMapper.selectSortedPrices(any())).thenAnswer(inv ->
                entities.stream().map(PropertyEntity::getPrice).sorted().toList()
        );

        when(propertyMapper.selectBedroomDistribution(any())).thenAnswer(inv ->
                entities.stream()
                        .collect(Collectors.groupingBy(PropertyEntity::getBedrooms, TreeMap::new, Collectors.counting()))
                        .entrySet().stream()
                        .<Map<String, Object>>map(e -> Map.of("bedrooms", e.getKey(), "cnt", e.getValue()))
                        .toList()
        );

        when(propertyMapper.selectPriceByDecade(any())).thenAnswer(inv ->
                entities.stream()
                        .collect(Collectors.groupingBy(
                                e -> (e.getYearBuilt() / 10) * 10 + "s",
                                TreeMap::new,
                                Collectors.toList()
                        ))
                        .entrySet().stream()
                        .<Map<String, Object>>map(e -> {
                            var s = e.getValue().stream().mapToDouble(PropertyEntity::getPrice).summaryStatistics();
                            return Map.of(
                                    "segment", e.getKey(),
                                    "cnt", s.getCount(),
                                    "avgPrice", s.getAverage(),
                                    "minPrice", s.getMin(),
                                    "maxPrice", s.getMax()
                            );
                        })
                        .toList()
        );

        when(propertyMapper.selectPriceBySchoolSegment(any())).thenAnswer(inv ->
                entities.stream()
                        .collect(Collectors.groupingBy(e -> {
                            double r = e.getSchoolRating();
                            if (r >= 8.5) return "Top (8.5+)";
                            if (r >= 7.5) return "High (7.5-8.4)";
                            return "Standard (<7.5)";
                        }))
                        .entrySet().stream()
                        .<Map<String, Object>>map(e -> {
                            var s = e.getValue().stream().mapToDouble(PropertyEntity::getPrice).summaryStatistics();
                            return Map.of(
                                    "segment", e.getKey(),
                                    "cnt", s.getCount(),
                                    "avgPrice", s.getAverage(),
                                    "minPrice", s.getMin(),
                                    "maxPrice", s.getMax()
                            );
                        })
                        .toList()
        );
    }

    @Test
    void healthEndpointReturnsUpAndDatasetCount() throws Exception {
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("UP")))
                .andExpect(jsonPath("$.service", is("market-analysis-api")))
                .andExpect(jsonPath("$.datasetRecords", is(50)));
    }

    @Test
    void getPropertiesFiltersAndSortsCorrectly() throws Exception {
        mockMvc.perform(get("/api/market/properties")
                        .param("bedrooms", "4")
                        .param("minPrice", "350000")
                        .param("sortBy", "price")
                        .param("sortDir", "desc"))
                .andExpect(status().isOk())
                .andExpect(header().exists("X-Cache-Name"))
                .andExpect(jsonPath("$", hasSize(greaterThan(0))))
                .andExpect(jsonPath("$[0].bedrooms", is(4)))
                .andExpect(jsonPath("$[0].price", is(410000.0)));
    }

    @Test
    void getPropertiesSupportsPagination() throws Exception {
        mockMvc.perform(get("/api/market/properties")
                        .param("page", "1")
                        .param("size", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(5)))
                .andExpect(jsonPath("$[0].id", is(6)));
    }

    @Test
    void getSummaryReturnsAggregatesAndSegments() throws Exception {
        mockMvc.perform(get("/api/market/summary"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Cache-Name", "marketSummary"))
                .andExpect(jsonPath("$.totalCount", is(50)))
                .andExpect(jsonPath("$.minPrice", is(160000.0)))
                .andExpect(jsonPath("$.maxPrice", is(410000.0)))
                .andExpect(jsonPath("$.bedroomDistribution.2", is(13)))
                .andExpect(jsonPath("$.bedroomDistribution.3", is(22)))
                .andExpect(jsonPath("$.bedroomDistribution.4", is(15)))
                .andExpect(jsonPath("$.priceByYearDecade", hasSize(greaterThan(0))))
                .andExpect(jsonPath("$.schoolRatingSegments", hasSize(3)));
    }

    @Test
    void exportCsvReturnsDownloadableCsv() throws Exception {
        mockMvc.perform(get("/api/market/export/csv")
                        .param("bedrooms", "2"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("housing_market_export.csv")))
                .andExpect(content().contentTypeCompatibleWith("text/csv"))
                .andExpect(content().string(containsString("id,square_footage,bedrooms,bathrooms,year_built,lot_size,distance_to_city_center,school_rating,price,price_per_sqft")));
    }

    @Test
    void invalidFilterRangeReturns400() throws Exception {
        mockMvc.perform(get("/api/market/properties")
                        .param("minPrice", "500000")
                        .param("maxPrice", "200000"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("minPrice")));
    }

    @Test
    void invalidWhatIfPayloadReturnsValidationErrors() throws Exception {
        mockMvc.perform(post("/api/market/what-if")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", is("Validation Failed")))
                .andExpect(jsonPath("$.fieldErrors.baseProperty").exists())
                .andExpect(jsonPath("$.fieldErrors.scenarios").exists());
    }

    @Test
    void cacheStatsEndpointReportsCaffeineMetrics() throws Exception {
        mockMvc.perform(get("/api/market/summary")).andExpect(status().isOk());
        mockMvc.perform(get("/api/market/summary")).andExpect(status().isOk());

        mockMvc.perform(get("/api/market/cache/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.marketSummary.hitCount", greaterThan(0)));
    }
}
