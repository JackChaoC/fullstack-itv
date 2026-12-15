from typing import Annotated

import httpx
from fastapi import Depends, Request

from estimator_api.dependencies.config import settings
from estimator_api.services.estimator import EstimatorService
from estimator_api.services.history_store import HistoryStore
from estimator_api.services.ml_client import MLModelClient


def get_http_client(request: Request) -> httpx.AsyncClient:
    client: httpx.AsyncClient | None = getattr(request.app.state, "http_client", None)
    if client is None:
        raise RuntimeError("HTTP client is not initialized")
    return client


HttpClientDep = Annotated[httpx.AsyncClient, Depends(get_http_client)]


def get_history_repo(request: Request) -> HistoryStore:
    store: HistoryStore | None = getattr(request.app.state, "history_store", None)
    if store is None:
        raise RuntimeError("History store is not initialized")
    return store


HistoryRepoDep = Annotated[HistoryStore, Depends(get_history_repo)]


def get_ml_client(
    http_client: Annotated[httpx.AsyncClient, Depends(get_http_client)],
) -> MLModelClient:
    return MLModelClient(
        http_client=http_client,
        base_url=settings.ml_model_url,
        timeout=settings.ml_timeout_seconds,
    )


MLClientDep = Annotated[MLModelClient, Depends(get_ml_client)]


def get_estimator_service(
    ml_client: Annotated[MLModelClient, Depends(get_ml_client)],
    history_repo: Annotated[HistoryStore, Depends(get_history_repo)],
) -> EstimatorService:
    return EstimatorService(ml_client=ml_client, history_store=history_repo)


EstimatorServiceDep = Annotated[EstimatorService, Depends(get_estimator_service)]
