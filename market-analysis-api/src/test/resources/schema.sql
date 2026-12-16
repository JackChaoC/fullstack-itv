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
);
