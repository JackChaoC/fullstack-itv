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

EXPOSE 3003

CMD ["uvicorn", "prediction_model.main:app", "--host", "0.0.0.0", "--port", "3003"]



# PYTHONDONTWRITEBYTECODE: ban "__pycache__/*.pyc"
# PYTHONUNBUFFERED: ban log buffer
# UV_COMPILE_BYTECODE: reuse complied .pyc in .venv (only rebuild image will recomplied)
# UV_LINK_MODE: when uv fill .venv, use copy instead hardlink
# PATH: put project bin path to the head

# --no-install-project: only download third-party module
# --no-editable: copy & compile src into .venv/site-packages instead of linking to src/
