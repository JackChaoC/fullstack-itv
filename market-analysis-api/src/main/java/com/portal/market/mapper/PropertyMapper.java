package com.portal.market.mapper;

import com.portal.market.entity.PropertyEntity;
import com.portal.market.model.PropertyFilterRequestDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

@Mapper
public interface PropertyMapper {

    int countAll();

    int batchInsert(@Param("records") List<PropertyEntity> records);

    List<PropertyEntity> selectByFilter(
            @Param("filter") PropertyFilterRequestDto filter,
            @Param("orderByColumn") String orderByColumn,
            @Param("orderDirection") String orderDirection,
            @Param("limit") Integer limit,
            @Param("offset") Integer offset
    );

    Map<String, Object> selectSummaryStats(@Param("filter") PropertyFilterRequestDto filter);

    List<Map<String, Object>> selectBedroomDistribution(@Param("filter") PropertyFilterRequestDto filter);

    List<Map<String, Object>> selectPriceByDecade(@Param("filter") PropertyFilterRequestDto filter);

    List<Map<String, Object>> selectPriceBySchoolSegment(@Param("filter") PropertyFilterRequestDto filter);

    List<Double> selectSortedPrices(@Param("filter") PropertyFilterRequestDto filter);
}
