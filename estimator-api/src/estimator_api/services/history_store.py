import threading
import time

import pymysql
from pymysql.cursors import DictCursor

from estimator_api.schemas.estimator import EstimateResponse, HouseFeatures

MYSQL_CREATE_TABLE = """
CREATE TABLE IF NOT EXISTS estimation_history (
    seq BIGINT AUTO_INCREMENT PRIMARY KEY,
    id VARCHAR(64) NOT NULL UNIQUE,
    property_name VARCHAR(255) NULL,
    square_footage DOUBLE NOT NULL,
    bedrooms INT NOT NULL,
    bathrooms DOUBLE NOT NULL,
    year_built INT NOT NULL,
    lot_size DOUBLE NOT NULL,
    distance_to_city_center DOUBLE NOT NULL,
    school_rating DOUBLE NOT NULL,
    predicted_price DOUBLE NOT NULL,
    price_per_sqft DOUBLE NOT NULL,
    created_at VARCHAR(64) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
"""


class HistoryStore:
    def __init__(
        self,
        mysql_host: str = "127.0.0.1",
        mysql_port: int = 3306,
        mysql_user: str = "estimator",
        mysql_password: str = "estimator_pass",
        mysql_database: str = "estimator_db",
    ) -> None:
        self._mysql_config = {
            "host": mysql_host,
            "port": mysql_port,
            "user": mysql_user,
            "password": mysql_password,
            "database": mysql_database,
            "charset": "utf8mb4",
            "cursorclass": DictCursor,
            "autocommit": False,
        }
        self._lock = threading.Lock()

    def init(self) -> None:
        self._init_mysql_with_retry()

    def _init_mysql_with_retry(self, retries: int = 10, delay_s: float = 1.5) -> None:
        last_exc: Exception | None = None
        for _ in range(retries):
            try:
                conn = self._mysql_connect()
                try:
                    with conn.cursor() as cur:
                        cur.execute(MYSQL_CREATE_TABLE)
                    conn.commit()
                finally:
                    conn.close()
                return
            except Exception as exc:
                last_exc = exc
                time.sleep(delay_s)
        raise RuntimeError(f"Failed to initialize MySQL history store: {last_exc}") from last_exc

    def close(self) -> None:
        return None

    def _mysql_connect(self):
        return pymysql.connect(**self._mysql_config)

    @staticmethod
    def _row_to_response(row: dict) -> EstimateResponse:
        return EstimateResponse(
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

    def save(self, item: EstimateResponse) -> EstimateResponse:
        params = (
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
        )
        sql = """
        INSERT INTO estimation_history (
            id, property_name, square_footage, bedrooms, bathrooms,
            year_built, lot_size, distance_to_city_center, school_rating,
            predicted_price, price_per_sqft, created_at
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """
        conn = self._mysql_connect()
        try:
            with conn.cursor() as cur:
                cur.execute(sql, params)
            conn.commit()
        finally:
            conn.close()
        return item

    def list_all(self) -> list[EstimateResponse]:
        sql = """
        SELECT
            id, property_name, square_footage, bedrooms, bathrooms,
            year_built, lot_size, distance_to_city_center, school_rating,
            predicted_price, price_per_sqft, created_at
        FROM estimation_history
        ORDER BY created_at DESC, seq DESC
        """
        conn = self._mysql_connect()
        try:
            with conn.cursor() as cur:
                cur.execute(sql)
                rows = cur.fetchall()
        finally:
            conn.close()
        return [self._row_to_response(row) for row in rows]

    def delete_by_id(self, item_id: str) -> bool:
        conn = self._mysql_connect()
        try:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM estimation_history WHERE id = %s", (item_id,))
                affected = cur.rowcount
            conn.commit()
            return affected > 0
        finally:
            conn.close()

    def clear_all(self) -> int:
        conn = self._mysql_connect()
        try:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM estimation_history")
                affected = cur.rowcount
            conn.commit()
            return affected
        finally:
            conn.close()
