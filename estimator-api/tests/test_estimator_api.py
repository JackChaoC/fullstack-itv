import pytest
from fastapi.testclient import TestClient

from estimator_api.dependencies.dependencies import get_history_repo, get_ml_client
from estimator_api.main import create_app
from estimator_api.schemas.estimator import EstimateResponse, HouseFeatures
from estimator_api.services.ml_client import (
    MLServiceBadResponseError,
    MLServiceUnavailableError,
)


class InMemoryHistoryStore:
    def __init__(self) -> None:
        self._items: list[EstimateResponse] = []

    def save(self, item: EstimateResponse) -> EstimateResponse:
        self._items.insert(0, item)
        return item

    def list_all(self) -> list[EstimateResponse]:
        return list(self._items)

    def delete_by_id(self, item_id: str) -> bool:
        for idx, item in enumerate(self._items):
            if item.id == item_id:
                del self._items[idx]
                return True
        return False

    def clear_all(self) -> int:
        count = len(self._items)
        self._items.clear()
        return count


class FakeMLClient:
    def __init__(self, reachable: bool = True, fail_mode: str | None = None) -> None:
        self.reachable = reachable
        self.fail_mode = fail_mode

    async def check_health(self) -> bool:
        return self.reachable

    async def get_model_info(self) -> dict:
        if self.fail_mode == "unavailable":
            raise MLServiceUnavailableError("ML service unavailable")
        if self.fail_mode == "bad":
            raise MLServiceBadResponseError("ML service bad response")
        return {
            "model_type": "SGDRegressor",
            "features": [
                "square_footage",
                "bedrooms",
                "bathrooms",
                "year_built",
                "lot_size",
                "distance_to_city_center",
                "school_rating",
            ],
            "coefficients": {"square_footage": 120.5},
            "intercept": 50000.0,
            "metrics": {
                "r2_score": 0.91,
                "mae": 12000.0,
                "rmse": 15000.0,
                "train_samples": 400,
                "test_samples": 100,
            },
        }

    async def predict_single(self, features: HouseFeatures) -> float:
        if self.fail_mode == "unavailable":
            raise MLServiceUnavailableError("ML service unavailable")
        if self.fail_mode == "bad":
            raise MLServiceBadResponseError("ML service bad response")
        return round(features.square_footage * 150.0 + features.school_rating * 5000.0, 2)

    async def predict_batch(self, features_list: list[HouseFeatures]) -> list[float]:
        if self.fail_mode == "unavailable":
            raise MLServiceUnavailableError("ML service unavailable")
        if self.fail_mode == "bad":
            raise MLServiceBadResponseError("ML service bad response")
        return [
            round(item.square_footage * 150.0 + item.school_rating * 5000.0, 2)
            for item in features_list
        ]


@pytest.fixture()
def client():
    app = create_app()
    fake_ml = FakeMLClient()
    test_store = InMemoryHistoryStore()

    app.dependency_overrides[get_ml_client] = lambda: fake_ml
    app.dependency_overrides[get_history_repo] = lambda: test_store

    try:
        with TestClient(app) as test_client:
            yield test_client, fake_ml, test_store
    finally:
        app.dependency_overrides.clear()


def _sample_features(**overrides) -> dict:
    base = {
        "square_footage": 1550,
        "bedrooms": 3,
        "bathrooms": 2.0,
        "year_built": 1997,
        "lot_size": 6800,
        "distance_to_city_center": 4.1,
        "school_rating": 7.6,
    }
    base.update(overrides)
    return base


def test_health_and_model_info(client):
    test_client, fake_ml, _ = client

    resp = test_client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["ml_model_reachable"] is True

    fake_ml.reachable = False
    resp2 = test_client.get("/health")
    assert resp2.status_code == 200
    assert resp2.json()["ml_model_reachable"] is False

    info_resp = test_client.get("/api/estimator/model-info")
    assert info_resp.status_code == 200
    assert info_resp.json()["model_type"] == "SGDRegressor"


def test_validation_errors(client):
    test_client, _, _ = client

    bad_payloads = [
        _sample_features(square_footage=0),
        _sample_features(bedrooms=-1),
        _sample_features(bathrooms=-0.5),
        _sample_features(year_built=1799),
        _sample_features(year_built=2101),
        _sample_features(lot_size=-10),
        _sample_features(distance_to_city_center=-1),
        _sample_features(school_rating=10.5),
    ]
    for payload in bad_payloads:
        resp = test_client.post("/api/estimator/estimate", json=payload)
        assert resp.status_code == 422

    # Compare requires 2..5 properties
    assert test_client.post("/api/estimator/compare", json={"properties": [_sample_features()]}).status_code == 422
    assert (
        test_client.post(
            "/api/estimator/compare",
            json={"properties": [_sample_features() for _ in range(6)]},
        ).status_code
        == 422
    )


def test_estimate_and_history_crud(client):
    test_client, _, _ = client

    # Initially empty
    hist0 = test_client.get("/api/estimator/history")
    assert hist0.status_code == 200
    assert hist0.json() == {"items": [], "total": 0}

    # Create two estimates
    first = test_client.post(
        "/api/estimator/estimate",
        json=_sample_features(property_name="Maple Cottage"),
    )
    assert first.status_code == 200
    first_data = first.json()
    assert first_data["property_name"] == "Maple Cottage"
    assert first_data["predicted_price"] == 270500.0
    assert first_data["price_per_sqft"] == round(270500.0 / 1550, 2)
    assert first_data["id"]
    assert first_data["created_at"]

    second = test_client.post(
        "/api/estimator/estimate",
        json=_sample_features(square_footage=2000, school_rating=9.0),
    )
    assert second.status_code == 200
    second_data = second.json()

    # History returns newest first
    hist1 = test_client.get("/api/estimator/history")
    assert hist1.status_code == 200
    items = hist1.json()["items"]
    assert len(items) == 2
    assert items[0]["id"] == second_data["id"]
    assert items[1]["id"] == first_data["id"]

    # Delete single item
    del_one = test_client.delete(f"/api/estimator/history/{first_data['id']}")
    assert del_one.status_code == 200
    assert del_one.json() == {"deleted": 1}

    # Deleting missing item returns 404
    del_missing = test_client.delete("/api/estimator/history/non-existent-id")
    assert del_missing.status_code == 404

    # Clear all remaining history
    clear_resp = test_client.delete("/api/estimator/history")
    assert clear_resp.status_code == 200
    assert clear_resp.json() == {"deleted": 1}

    hist2 = test_client.get("/api/estimator/history")
    assert hist2.status_code == 200
    assert hist2.json() == {"items": [], "total": 0}


def test_compare_properties(client):
    test_client, _, _ = client

    payload = {
        "properties": [
            _sample_features(property_name="Starter Home", square_footage=1200, school_rating=6.0),
            _sample_features(property_name="Family Home", square_footage=2200, school_rating=9.0),
            _sample_features(square_footage=1600, school_rating=7.5),
        ]
    }
    resp = test_client.post("/api/estimator/compare", json=payload)
    assert resp.status_code == 200
    data = resp.json()

    assert len(data["results"]) == 3
    assert data["results"][0]["property_name"] == "Starter Home"
    assert data["results"][2]["property_name"] == "Property 3"
    assert data["summary"]["count"] == 3
    assert data["summary"]["cheapest_property"] == "Starter Home"
    assert data["summary"]["most_expensive_property"] == "Family Home"
    assert data["summary"]["price_spread"] == round(
        data["summary"]["max_price"] - data["summary"]["min_price"], 2
    )


def test_ml_error_mapping(client):
    test_client, fake_ml, _ = client

    fake_ml.fail_mode = "unavailable"
    assert test_client.post("/api/estimator/estimate", json=_sample_features()).status_code == 503
    assert test_client.get("/api/estimator/model-info").status_code == 503

    fake_ml.fail_mode = "bad"
    assert test_client.post("/api/estimator/estimate", json=_sample_features()).status_code == 502
    assert test_client.get("/api/estimator/model-info").status_code == 502
