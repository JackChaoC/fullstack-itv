package com.portal.market;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:market_test;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.sql.init.mode=always"
})
@AutoConfigureMockMvc
class MarketControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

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
