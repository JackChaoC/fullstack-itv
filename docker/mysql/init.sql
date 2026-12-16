CREATE DATABASE IF NOT EXISTS estimator_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS market_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON estimator_db.* TO 'estimator'@'%';
GRANT ALL PRIVILEGES ON market_db.* TO 'estimator'@'%';
FLUSH PRIVILEGES;

USE estimator_db;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

USE market_db;

CREATE TABLE IF NOT EXISTS properties (
    id INT PRIMARY KEY,
    square_footage DOUBLE NOT NULL,
    bedrooms INT NOT NULL,
    bathrooms DOUBLE NOT NULL,
    year_built INT NOT NULL,
    lot_size DOUBLE NOT NULL,
    distance_to_city_center DOUBLE NOT NULL,
    school_rating DOUBLE NOT NULL,
    price DOUBLE NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
