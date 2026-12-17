package com.portal.market.model;

import java.util.List;
import java.util.Map;

public record MarketSummaryResponseDto(
        int totalCount,
        double avgPrice,
        double medianPrice,
        double minPrice,
        double maxPrice,
        double avgSquareFootage,
        double avgPricePerSqft,
        double avgSchoolRating,
        Map<Integer, Long> bedroomDistribution,
        List<SegmentStat> priceByYearDecade,
        List<SegmentStat> schoolRatingSegments
) {
    public record SegmentStat(
            String segment,
            long count,
            double avgPrice,
            double minPrice,
            double maxPrice
    ) {}
}
