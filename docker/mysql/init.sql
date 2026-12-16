CREATE DATABASE IF NOT EXISTS estimator_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS market_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON estimator_db.* TO 'estimator'@'%';
GRANT ALL PRIVILEGES ON market_db.* TO 'estimator'@'%';
FLUSH PRIVILEGES;
