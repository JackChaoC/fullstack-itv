package com.portal.market.repository;

import com.portal.market.entity.PropertyEntity;
import com.portal.market.exception.BadRequestException;
import com.portal.market.mapper.PropertyMapper;
import com.portal.market.model.MarketSummaryResponseDto;
import com.portal.market.model.MarketSummaryResponseDto.SegmentStat;
import com.portal.market.model.PropertyFilterRequestDto;
import com.portal.market.model.PropertyResponseDto;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Repository
public class PropertyRepository {

    private static final List<String> SCHOOL_SEGMENT_ORDER = List.of(
            "Top (8.5+)",
            "High (7.5-8.4)",
            "Standard (<7.5)"
    );

    private final PropertyMapper propertyMapper;

    public PropertyRepository(PropertyMapper propertyMapper) {
        this.propertyMapper = propertyMapper;
    }

    public int count() {
        return propertyMapper.countAll();
    }

    public void saveAll(List<PropertyResponseDto> records) {
        if (records == null || records.isEmpty()) {
            return;
        }
        List<PropertyEntity> entities = records.stream()
                .map(PropertyRepository::toEntity)
                .toList();
        propertyMapper.batchInsert(entities);
    }

    public List<PropertyResponseDto> findProperties(PropertyFilterRequestDto filter) {
        String orderByColumn = resolveOrderByColumn(filter.normalizedSortBy());
        String orderDirection = "desc".equalsIgnoreCase(filter.normalizedSortDir()) ? "DESC" : "ASC";
        Integer limit = filter.size();
        Integer offset = (filter.size() != null && filter.page() != null)
                ? filter.page() * filter.size()
                : null;

        return propertyMapper.selectByFilter(filter, orderByColumn, orderDirection, limit, offset)
                .stream()
                .map(PropertyRepository::toRecord)
                .toList();
    }

    public MarketSummaryResponseDto aggregateProperties(PropertyFilterRequestDto filter) {
        Map<String, Object> stats = propertyMapper.selectSummaryStats(filter);
        int totalCount = stats == null ? 0 : toInt(stats.get("totalCount"));
        if (totalCount == 0) {
            return new MarketSummaryResponseDto(
                    0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
                    Map.of(), List.of(), List.of()
            );
        }

        double medianPrice = computeMedian(propertyMapper.selectSortedPrices(filter));

        Map<Integer, Long> bedroomDist = new LinkedHashMap<>();
        for (Map<String, Object> row : propertyMapper.selectBedroomDistribution(filter)) {
            bedroomDist.put(toInt(row.get("bedrooms")), toLong(row.get("cnt")));
        }

        List<SegmentStat> byDecade = propertyMapper.selectPriceByDecade(filter).stream()
                .map(PropertyRepository::toSegmentStat)
                .toList();

        Map<String, SegmentStat> schoolMap = new LinkedHashMap<>();
        for (Map<String, Object> row : propertyMapper.selectPriceBySchoolSegment(filter)) {
            SegmentStat stat = toSegmentStat(row);
            schoolMap.put(stat.segment(), stat);
        }
        List<SegmentStat> schoolSegments = SCHOOL_SEGMENT_ORDER.stream()
                .filter(schoolMap::containsKey)
                .map(schoolMap::get)
                .toList();

        return new MarketSummaryResponseDto(
                totalCount,
                round2(toDouble(stats.get("avgPrice"))),
                round2(medianPrice),
                round2(toDouble(stats.get("minPrice"))),
                round2(toDouble(stats.get("maxPrice"))),
                round2(toDouble(stats.get("avgSquareFootage"))),
                round2(toDouble(stats.get("avgPricePerSqft"))),
                round2(toDouble(stats.get("avgSchoolRating"))),
                bedroomDist,
                byDecade,
                schoolSegments
        );
    }

    private static String resolveOrderByColumn(String sortBy) {
        return switch (sortBy) {
            case "id" -> "id";
            case "price" -> "price";
            case "squareFootage", "square_footage" -> "square_footage";
            case "bedrooms" -> "bedrooms";
            case "bathrooms" -> "bathrooms";
            case "yearBuilt", "year_built" -> "year_built";
            case "lotSize", "lot_size" -> "lot_size";
            case "distanceToCityCenter", "distance_to_city_center" -> "distance_to_city_center";
            case "schoolRating", "school_rating" -> "school_rating";
            case "pricePerSqft", "price_per_sqft" -> "(price / square_footage)";
            default -> throw new BadRequestException("Unsupported sortBy field: " + sortBy);
        };
    }

    private static SegmentStat toSegmentStat(Map<String, Object> row) {
        return new SegmentStat(
                String.valueOf(row.get("segment")),
                toLong(row.get("cnt")),
                round2(toDouble(row.get("avgPrice"))),
                round2(toDouble(row.get("minPrice"))),
                round2(toDouble(row.get("maxPrice")))
        );
    }

    private static double computeMedian(List<Double> sorted) {
        if (sorted == null || sorted.isEmpty()) {
            return 0.0;
        }
        int n = sorted.size();
        if (n % 2 == 1) {
            return sorted.get(n / 2);
        }
        return (sorted.get(n / 2 - 1) + sorted.get(n / 2)) / 2.0;
    }

    private static int toInt(Object val) {
        return val instanceof Number num ? num.intValue() : 0;
    }

    private static long toLong(Object val) {
        return val instanceof Number num ? num.longValue() : 0L;
    }

    private static double toDouble(Object val) {
        return val instanceof Number num ? num.doubleValue() : 0.0;
    }

    private static double round2(double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    private static PropertyEntity toEntity(PropertyResponseDto record) {
        return new PropertyEntity(
                record.id(),
                record.squareFootage(),
                record.bedrooms(),
                record.bathrooms(),
                record.yearBuilt(),
                record.lotSize(),
                record.distanceToCityCenter(),
                record.schoolRating(),
                record.price()
        );
    }

    private static PropertyResponseDto toRecord(PropertyEntity entity) {
        return new PropertyResponseDto(
                entity.getId(),
                entity.getSquareFootage(),
                entity.getBedrooms(),
                entity.getBathrooms(),
                entity.getYearBuilt(),
                entity.getLotSize(),
                entity.getDistanceToCityCenter(),
                entity.getSchoolRating(),
                entity.getPrice()
        );
    }
}
