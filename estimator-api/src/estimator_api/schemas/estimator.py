from pydantic import BaseModel, ConfigDict, Field


class HouseFeatures(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "square_footage": 1550,
                "bedrooms": 3,
                "bathrooms": 2.0,
                "year_built": 1997,
                "lot_size": 6800,
                "distance_to_city_center": 4.1,
                "school_rating": 7.6,
            }
        }
    )

    square_footage: float = Field(..., gt=0, description="Square footage (> 0)")
    bedrooms: int = Field(..., ge=0, description="Number of bedrooms (>= 0)")
    bathrooms: float = Field(..., ge=0, description="Number of bathrooms (>= 0)")
    year_built: int = Field(..., ge=1800, le=2100, description="Year built (1800-2100)")
    lot_size: float = Field(..., gt=0, description="Lot size in sq ft (> 0)")
    distance_to_city_center: float = Field(..., ge=0, description="Distance to city center (>= 0)")
    school_rating: float = Field(..., ge=0, le=10, description="School rating (0-10)")


class EstimateRequest(HouseFeatures):
    property_name: str | None = Field(
        default=None,
        max_length=120,
        description="Optional label for the property",
    )


class EstimateResponse(BaseModel):
    id: str
    property_name: str | None = None
    features: HouseFeatures
    predicted_price: float
    price_per_sqft: float
    created_at: str


class HistoryListResponse(BaseModel):
    items: list[EstimateResponse]
    total: int


class DeleteHistoryResponse(BaseModel):
    deleted: int


class ComparePropertyItem(HouseFeatures):
    property_name: str | None = Field(
        default=None,
        max_length=120,
        description="Optional label for this compared property",
    )


class CompareRequest(BaseModel):
    properties: list[ComparePropertyItem] = Field(..., min_length=2, max_length=5)


class ComparedPropertyResult(BaseModel):
    index: int
    property_name: str
    features: HouseFeatures
    predicted_price: float
    price_per_sqft: float
    diff_from_min: float
    diff_from_avg: float


class ComparisonSummary(BaseModel):
    count: int
    min_price: float
    max_price: float
    avg_price: float
    price_spread: float
    cheapest_property: str
    most_expensive_property: str
    best_value_per_sqft_property: str


class CompareResponse(BaseModel):
    results: list[ComparedPropertyResult]
    summary: ComparisonSummary
