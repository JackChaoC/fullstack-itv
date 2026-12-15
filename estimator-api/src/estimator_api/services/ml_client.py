from typing import Any

import httpx

from estimator_api.schemas.estimator import HouseFeatures


class MLServiceUnavailableError(Exception):
    """Raised when the upstream prediction-model service cannot be reached or times out."""


class MLServiceBadResponseError(Exception):
    """Raised when the upstream prediction-model service returns an unexpected error or payload."""


class MLModelClient:
    def __init__(
        self,
        http_client: httpx.AsyncClient,
        base_url: str,
        timeout: float = 10.0,
    ) -> None:
        self._http_client = http_client
        self._base_url = base_url.rstrip("/")
        self._timeout = timeout

    async def check_health(self) -> bool:
        try:
            response = await self._http_client.get(
                f"{self._base_url}/health",
                timeout=min(self._timeout, 3.0),
            )
            if response.status_code != 200:
                return False
            data = response.json()
            return isinstance(data, dict) and data.get("status") == "ok"
        except (httpx.HTTPError, ValueError):
            return False

    async def get_model_info(self) -> dict[str, Any]:
        data = await self._request("GET", "/model-info")
        if not isinstance(data, dict):
            raise MLServiceBadResponseError("Invalid /model-info payload from prediction-model")
        return data

    async def predict_single(self, features: HouseFeatures) -> float:
        data = await self._request("POST", "/predict", json=features.model_dump())
        if not isinstance(data, dict) or "predicted_price" not in data:
            raise MLServiceBadResponseError("Invalid single /predict payload from prediction-model")
        return float(data["predicted_price"])

    async def predict_batch(self, features_list: list[HouseFeatures]) -> list[float]:
        payload = [item.model_dump() for item in features_list]
        data = await self._request("POST", "/predict", json=payload)
        if not isinstance(data, dict) or "predictions" not in data:
            raise MLServiceBadResponseError("Invalid batch /predict payload from prediction-model")
        predictions = data["predictions"]
        if not isinstance(predictions, list) or len(predictions) != len(features_list):
            raise MLServiceBadResponseError(
                "Prediction count mismatch from prediction-model /predict"
            )
        return [float(price) for price in predictions]

    async def _request(self, method: str, path: str, json: Any = None) -> Any:
        url = f"{self._base_url}{path}"
        try:
            response = await self._http_client.request(
                method,
                url,
                json=json,
                timeout=self._timeout,
            )
        except httpx.TimeoutException as exc:
            raise MLServiceUnavailableError(
                f"Prediction model service timed out calling {path}"
            ) from exc
        except httpx.RequestError as exc:
            raise MLServiceUnavailableError(
                f"Prediction model service is unreachable at {self._base_url}"
            ) from exc

        if response.status_code >= 500:
            raise MLServiceBadResponseError(
                f"Prediction model service returned {response.status_code} for {path}"
            )
        if response.status_code >= 400:
            raise MLServiceBadResponseError(
                f"Prediction model service rejected request ({response.status_code}): {response.text}"
            )

        try:
            return response.json()
        except ValueError as exc:
            raise MLServiceBadResponseError(
                f"Prediction model service returned invalid JSON for {path}"
            ) from exc
