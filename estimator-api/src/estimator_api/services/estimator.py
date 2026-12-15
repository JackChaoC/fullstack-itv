from datetime import UTC, datetime
from uuid import uuid4

from estimator_api.schemas.estimator import (
    ComparedPropertyResult,
    CompareRequest,
    CompareResponse,
    ComparisonSummary,
    EstimateRequest,
    EstimateResponse,
    HistoryListResponse,
    HouseFeatures,
)
from estimator_api.schemas.model_info import ModelInfoResponse
from estimator_api.services.history_store import HistoryStore
from estimator_api.services.ml_client import MLModelClient


class EstimatorService:
    def __init__(self, ml_client: MLModelClient, history_store: HistoryStore) -> None:
        self._ml_client = ml_client
        self._history_store = history_store

    async def get_model_info(self) -> ModelInfoResponse:
        info = await self._ml_client.get_model_info()
        return ModelInfoResponse(**info)

    async def estimate(self, request: EstimateRequest) -> EstimateResponse:
        features = HouseFeatures(
            square_footage=request.square_footage,
            bedrooms=request.bedrooms,
            bathrooms=request.bathrooms,
            year_built=request.year_built,
            lot_size=request.lot_size,
            distance_to_city_center=request.distance_to_city_center,
            school_rating=request.school_rating,
        )
        predicted_price = round(await self._ml_client.predict_single(features), 2)
        price_per_sqft = round(predicted_price / features.square_footage, 2)
        property_name = request.property_name.strip() if request.property_name else None

        item = EstimateResponse(
            id=str(uuid4()),
            property_name=property_name or None,
            features=features,
            predicted_price=predicted_price,
            price_per_sqft=price_per_sqft,
            created_at=datetime.now(UTC).isoformat(),
        )
        return self._history_store.save(item)

    async def compare(self, request: CompareRequest) -> CompareResponse:
        features_list = [
            HouseFeatures(
                square_footage=prop.square_footage,
                bedrooms=prop.bedrooms,
                bathrooms=prop.bathrooms,
                year_built=prop.year_built,
                lot_size=prop.lot_size,
                distance_to_city_center=prop.distance_to_city_center,
                school_rating=prop.school_rating,
            )
            for prop in request.properties
        ]
        raw_predictions = await self._ml_client.predict_batch(features_list)
        prices = [round(price, 2) for price in raw_predictions]

        min_price = min(prices)
        max_price = max(prices)
        avg_price = round(sum(prices) / len(prices), 2)

        results: list[ComparedPropertyResult] = []
        for idx, (prop, features, price) in enumerate(
            zip(request.properties, features_list, prices, strict=True)
        ):
            label = (prop.property_name or "").strip() or f"Property {idx + 1}"
            price_per_sqft = round(price / features.square_footage, 2)
            results.append(
                ComparedPropertyResult(
                    index=idx,
                    property_name=label,
                    features=features,
                    predicted_price=price,
                    price_per_sqft=price_per_sqft,
                    diff_from_min=round(price - min_price, 2),
                    diff_from_avg=round(price - avg_price, 2),
                )
            )

        cheapest = min(results, key=lambda r: r.predicted_price)
        most_expensive = max(results, key=lambda r: r.predicted_price)
        best_value = min(results, key=lambda r: r.price_per_sqft)

        summary = ComparisonSummary(
            count=len(results),
            min_price=min_price,
            max_price=max_price,
            avg_price=avg_price,
            price_spread=round(max_price - min_price, 2),
            cheapest_property=cheapest.property_name,
            most_expensive_property=most_expensive.property_name,
            best_value_per_sqft_property=best_value.property_name,
        )
        return CompareResponse(results=results, summary=summary)

    def list_history(self) -> HistoryListResponse:
        items = self._history_store.list_all()
        return HistoryListResponse(items=items, total=len(items))

    def delete_history_item(self, item_id: str) -> bool:
        return self._history_store.delete_by_id(item_id)

    def clear_history(self) -> int:
        return self._history_store.clear_all()
