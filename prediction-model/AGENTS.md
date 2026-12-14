# Prediction Model — Agent Guidelines

## Dependency Injection

Use native FastAPI layered `Depends` factory functions rather than third-party IoC containers (`dependency_injector`, `dishka`, etc.) or assembling service graphs inside `lifespan`.

- **`lifespan` (`src/prediction_model/main.py`)**: Initialize and tear down only shared application-level infrastructure and singleton resources on `app.state` (e.g., DB engine/pool, cache client, loaded/trained ML model).
- **Dependency factories (`src/prediction_model/dependencies/dependencies.py`)**:
  - Read `app.state` singletons via `request: Request` when needed.
  - Compose multi-layer or request-scoped dependencies (e.g., `get_db` → `get_repo` → `get_service`) using nested `Depends(...)`.
  - Define `Annotated[..., Depends(...)]` type aliases for dependencies shared across routes.
- **Routes (`src/prediction_model/api/routes/`)**: Inject only the required service/use-case dependency; keep construction logic out of route handlers.
- **Testing**: Override dependencies with `app.dependency_overrides` instead of patching `app.state` or internal constructors.
