import sqlite3
import threading
from pathlib import Path

from estimator_api.schemas.estimator import EstimateResponse, HouseFeatures


class HistoryStore:
    def __init__(self, db_path: str) -> None:
        self._db_path = db_path
        self._lock = threading.Lock()
        self._conn: sqlite3.Connection | None = None

    def init(self) -> None:
        if self._db_path != ":memory:":
            Path(self._db_path).parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(self._db_path, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        with self._lock:
            self._conn.execute(
                """
                CREATE TABLE IF NOT EXISTS estimation_history (
                    id TEXT PRIMARY KEY,
                    property_name TEXT,
                    square_footage REAL NOT NULL,
                    bedrooms INTEGER NOT NULL,
                    bathrooms REAL NOT NULL,
                    year_built INTEGER NOT NULL,
                    lot_size REAL NOT NULL,
                    distance_to_city_center REAL NOT NULL,
                    school_rating REAL NOT NULL,
                    predicted_price REAL NOT NULL,
                    price_per_sqft REAL NOT NULL,
                    created_at TEXT NOT NULL
                )
                """
            )
            self._conn.commit()

    def close(self) -> None:
        with self._lock:
            if self._conn is not None:
                self._conn.close()
                self._conn = None

    def _require_conn(self) -> sqlite3.Connection:
        if self._conn is None:
            raise RuntimeError("HistoryStore is not initialized")
        return self._conn

    def save(self, item: EstimateResponse) -> EstimateResponse:
        conn = self._require_conn()
        with self._lock:
            conn.execute(
                """
                INSERT INTO estimation_history (
                    id,
                    property_name,
                    square_footage,
                    bedrooms,
                    bathrooms,
                    year_built,
                    lot_size,
                    distance_to_city_center,
                    school_rating,
                    predicted_price,
                    price_per_sqft,
                    created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    item.id,
                    item.property_name,
                    item.features.square_footage,
                    item.features.bedrooms,
                    item.features.bathrooms,
                    item.features.year_built,
                    item.features.lot_size,
                    item.features.distance_to_city_center,
                    item.features.school_rating,
                    item.predicted_price,
                    item.price_per_sqft,
                    item.created_at,
                ),
            )
            conn.commit()
        return item

    def list_all(self) -> list[EstimateResponse]:
        conn = self._require_conn()
        with self._lock:
            rows = conn.execute(
                """
                SELECT
                    id,
                    property_name,
                    square_footage,
                    bedrooms,
                    bathrooms,
                    year_built,
                    lot_size,
                    distance_to_city_center,
                    school_rating,
                    predicted_price,
                    price_per_sqft,
                    created_at
                FROM estimation_history
                ORDER BY created_at DESC, rowid DESC
                """
            ).fetchall()

        return [
            EstimateResponse(
                id=row["id"],
                property_name=row["property_name"],
                features=HouseFeatures(
                    square_footage=row["square_footage"],
                    bedrooms=row["bedrooms"],
                    bathrooms=row["bathrooms"],
                    year_built=row["year_built"],
                    lot_size=row["lot_size"],
                    distance_to_city_center=row["distance_to_city_center"],
                    school_rating=row["school_rating"],
                ),
                predicted_price=row["predicted_price"],
                price_per_sqft=row["price_per_sqft"],
                created_at=row["created_at"],
            )
            for row in rows
        ]

    def delete_by_id(self, item_id: str) -> bool:
        conn = self._require_conn()
        with self._lock:
            cursor = conn.execute(
                "DELETE FROM estimation_history WHERE id = ?",
                (item_id,),
            )
            conn.commit()
            return cursor.rowcount > 0

    def clear_all(self) -> int:
        conn = self._require_conn()
        with self._lock:
            cursor = conn.execute("DELETE FROM estimation_history")
            conn.commit()
            return cursor.rowcount
