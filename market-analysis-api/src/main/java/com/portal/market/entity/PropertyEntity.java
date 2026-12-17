package com.portal.market.entity;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PropertyEntity {

    private Integer id;
    private Double squareFootage;
    private Integer bedrooms;
    private Double bathrooms;
    private Integer yearBuilt;
    private Double lotSize;
    private Double distanceToCityCenter;
    private Double schoolRating;
    private Double price;
}
