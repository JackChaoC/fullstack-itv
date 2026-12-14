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

    square_footage: float = Field(..., gt=0, description="房屋面积（平方英尺）")
    bedrooms: int = Field(..., ge=0, description="卧室数量")
    bathrooms: float = Field(..., ge=0, description="浴室数量")
    year_built: int = Field(..., ge=1800, le=2100, description="建造年份")
    lot_size: float = Field(..., gt=0, description="占地面积（平方英尺）")
    distance_to_city_center: float = Field(..., ge=0, description="到市中心距离")
    school_rating: float = Field(..., ge=0, le=10, description="学区评分（0-10）")


class SinglePredictionResponse(BaseModel):
    predicted_price: float


class BatchPredictionResponse(BaseModel):
    predictions: list[float]
