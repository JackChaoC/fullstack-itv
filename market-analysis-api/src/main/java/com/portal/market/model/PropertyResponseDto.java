package com.portal.market.model;

public record PropertyResponseDto(
        int id,
        double squareFootage,
        int bedrooms,
        double bathrooms,
        int yearBuilt,
        double lotSize,
        double distanceToCityCenter,
        double schoolRating,
        double price
) {
    public double pricePerSqft() {
        return squareFootage > 0 ? price / squareFootage : 0.0;
    }

    public String yearDecade() {
        int decade = (yearBuilt / 10) * 10;
        return decade + "s";
    }

    public String schoolRatingSegment() {
        if (schoolRating >= 8.5) {
            return "Top (8.5+)";
        } else if (schoolRating >= 7.5) {
            return "High (7.5-8.4)";
        } else {
            return "Standard (<7.5)";
        }
    }
}
