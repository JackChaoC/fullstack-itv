FROM ghcr.io/astral-sh/uv:python3.14-bookworm-slim

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PATH="/app/.venv/bin:$PATH"

# Install dependencies first to leverage Docker layer caching
COPY pyproject.toml uv.lock README.md ./
RUN uv sync --frozen --no-dev --no-install-project

# Copy source code and install the project
COPY src ./src
RUN uv sync --frozen --no-dev --no-editable

EXPOSE 3002

CMD ["uvicorn", "estimator_api.main:app", "--host", "0.0.0.0", "--port", "3002"]
