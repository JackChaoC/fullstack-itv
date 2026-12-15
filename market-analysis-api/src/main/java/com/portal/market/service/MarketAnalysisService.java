package com.portal.market.service;

import com.portal.market.config.CacheConfig;
import com.portal.market.exception.BadRequestException;
import com.portal.market.model.MarketSummaryResponse;
import com.portal.market.model.MarketSummaryResponse.SegmentStat;
import com.portal.market.model.PropertyFilter;
import com.portal.market.model.PropertyRecord;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.DoubleSummaryStatistics;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

@Service
public class MarketAnalysisService {

    private static final List<String> SCHOOL_SEGMENT_ORDER = List.of(
            "Top (8.5+)",
            "High (7.5-8.4)",
            "Standard (<7.5)"
    );

    private final DatasetLoaderService datasetLoader;

    public MarketAnalysisService(DatasetLoaderService datasetLoader) {
        this.datasetLoader = datasetLoader;
    }

    @Cacheable(value = CacheConfig.PROPERTIES_CACHE, key = "#filter.toString()")
    public List<PropertyRecord> getFilteredProperties(PropertyFilter filter) {
        validateFilterRanges(filter);
        Comparator<PropertyRecord> comparator = resolveComparator(filter.normalizedSortBy(), filter.normalizedSortDir());

        return datasetLoader.getAllProperties().stream()
                .filter(p -> matchesFilter(p, filter))
                .sorted(comparator)
                .toList();
    }

    @Cacheable(value = CacheConfig.MARKET_SUMMARY_CACHE, key = "#filter.toString()")
    public MarketSummaryResponse getMarketSummary(PropertyFilter filter) {
        validateFilterRanges(filter);
        List<PropertyRecord> matched = datasetLoader.getAllProperties().stream()
                .filter(p -> matchesFilter(p, filter))
                .toList();

        if (matched.isEmpty()) {
            return new MarketSummaryResponse(
                    0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
                    Map.of(), List.of(), List.of()
            );
        }

        DoubleSummaryStatistics priceStats = matched.stream()
                .mapToDouble(PropertyRecord::price)
                .summaryStatistics();

        double medianPrice = computeMedian(matched.stream()
                .map(PropertyRecord::price)
                .sorted()
                .toList());

        double avgSqft = matched.stream()
                .mapToDouble(PropertyRecord::squareFootage)
                .average()
                .orElse(0.0);

        double avgPricePerSqft = matched.stream()
                .mapToDouble(PropertyRecord::pricePerSqft)
                .average()
                .orElse(0.0);

        double avgSchoolRating = matched.stream()
                .mapToDouble(PropertyRecord::schoolRating)
                .average()
                .orElse(0.0);

        Map<Integer, Long> bedroomDist = matched.stream()
                .collect(Collectors.groupingBy(
                        PropertyRecord::bedrooms,
                        TreeMap::new,
                        Collectors.counting()
                ));

        List<SegmentStat> byDecade = matched.stream()
                .collect(Collectors.groupingBy(
                        PropertyRecord::yearDecade,
                        TreeMap::new,
                        Collectors.toList()
                ))
                .entrySet().stream()
                .map(e -> toSegmentStat(e.getKey(), e.getValue()))
                .toList();

        Map<String, List<PropertyRecord>> bySchool = matched.stream()
                .collect(Collectors.groupingBy(PropertyRecord::schoolRatingSegment));

        List<SegmentStat> schoolSegments = SCHOOL_SEGMENT_ORDER.stream()
                .filter(bySchool::containsKey)
                .map(seg -> toSegmentStat(seg, bySchool.get(seg)))
                .toList();

        return new MarketSummaryResponse(
                matched.size(),
                round2(priceStats.getAverage()),
                round2(medianPrice),
                round2(priceStats.getMin()),
                round2(priceStats.getMax()),
                round2(avgSqft),
                round2(avgPricePerSqft),
                round2(avgSchoolRating),
                new LinkedHashMap<>(bedroomDist),
                byDecade,
                schoolSegments
        );
    }

    public String exportCsv(PropertyFilter filter) {
        List<PropertyRecord> rows = getFilteredProperties(filter);
        StringBuilder sb = new StringBuilder();
        sb.append("id,square_footage,bedrooms,bathrooms,year_built,lot_size,distance_to_city_center,school_rating,price,price_per_sqft\n");
        for (PropertyRecord p : rows) {
            sb.append(p.id()).append(',')
                    .append(formatNum(p.squareFootage())).append(',')
                    .append(p.bedrooms()).append(',')
                    .append(formatNum(p.bathrooms())).append(',')
                    .append(p.yearBuilt()).append(',')
                    .append(formatNum(p.lotSize())).append(',')
                    .append(formatNum(p.distanceToCityCenter())).append(',')
                    .append(formatNum(p.schoolRating())).append(',')
                    .append(formatNum(p.price())).append(',')
                    .append(round2(p.pricePerSqft()))
                    .append('\n');
        }
        return sb.toString();
    }

    private void validateFilterRanges(PropertyFilter f) {
        if (f.minPrice() != null && f.maxPrice() != null && f.minPrice() > f.maxPrice()) {
            throw new BadRequestException("minPrice cannot be greater than maxPrice");
        }
        if (f.minSqft() != null && f.maxSqft() != null && f.minSqft() > f.maxSqft()) {
            throw new BadRequestException("minSqft cannot be greater than maxSqft");
        }
        if (f.minYearBuilt() != null && f.maxYearBuilt() != null && f.minYearBuilt() > f.maxYearBuilt()) {
            throw new BadRequestException("minYearBuilt cannot be greater than maxYearBuilt");
        }
    }

    private boolean matchesFilter(PropertyRecord p, PropertyFilter f) {
        if (f.minPrice() != null && p.price() < f.minPrice()) return false;
        if (f.maxPrice() != null && p.price() > f.maxPrice()) return false;
        if (f.bedrooms() != null && p.bedrooms() != f.bedrooms()) return false;
        if (f.minSqft() != null && p.squareFootage() < f.minSqft()) return false;
        if (f.maxSqft() != null && p.squareFootage() > f.maxSqft()) return false;
        if (f.minSchoolRating() != null && p.schoolRating() < f.minSchoolRating()) return false;
        if (f.minYearBuilt() != null && p.yearBuilt() < f.minYearBuilt()) return false;
        if (f.maxYearBuilt() != null && p.yearBuilt() > f.maxYearBuilt()) return false;
        return true;
    }

    private Comparator<PropertyRecord> resolveComparator(String sortBy, String sortDir) {
        Comparator<PropertyRecord> base = switch (sortBy) {
            case "id" -> Comparator.comparingInt(PropertyRecord::id);
            case "price" -> Comparator.comparingDouble(PropertyRecord::price);
            case "squareFootage", "square_footage" -> Comparator.comparingDouble(PropertyRecord::squareFootage);
            case "bedrooms" -> Comparator.comparingInt(PropertyRecord::bedrooms);
            case "bathrooms" -> Comparator.comparingDouble(PropertyRecord::bathrooms);
            case "yearBuilt", "year_built" -> Comparator.comparingInt(PropertyRecord::yearBuilt);
            case "lotSize", "lot_size" -> Comparator.comparingDouble(PropertyRecord::lotSize);
            case "distanceToCityCenter", "distance_to_city_center" -> Comparator.comparingDouble(PropertyRecord::distanceToCityCenter);
            case "schoolRating", "school_rating" -> Comparator.comparingDouble(PropertyRecord::schoolRating);
            case "pricePerSqft", "price_per_sqft" -> Comparator.comparingDouble(PropertyRecord::pricePerSqft);
            default -> throw new BadRequestException("Unsupported sortBy field: " + sortBy);
        };
        return "desc".equalsIgnoreCase(sortDir) ? base.reversed() : base;
    }

    private SegmentStat toSegmentStat(String segment, List<PropertyRecord> records) {
        DoubleSummaryStatistics stats = records.stream()
                .mapToDouble(PropertyRecord::price)
                .summaryStatistics();
        return new SegmentStat(
                segment,
                stats.getCount(),
                round2(stats.getAverage()),
                round2(stats.getMin()),
                round2(stats.getMax())
        );
    }

    private double computeMedian(List<Double> sorted) {
        int n = sorted.size();
        if (n == 0) return 0.0;
        if (n % 2 == 1) {
            return sorted.get(n / 2);
        }
        return (sorted.get(n / 2 - 1) + sorted.get(n / 2)) / 2.0;
    }

    private double round2(double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    private String formatNum(double value) {
        if (value == Math.floor(value) && !Double.isInfinite(value)) {
            return String.valueOf((long) value);
        }
        return String.valueOf(value);
    }
}
