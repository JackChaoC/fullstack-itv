export interface HouseFeatures {
  square_footage: number;
  bedrooms: number;
  bathrooms: number;
  year_built: number;
  lot_size: number;
  distance_to_city_center: number;
  school_rating: number;
  property_name?: string;
}

export interface ModelMetrics {
  r2_score: number;
  mae: number;
  rmse: number;
  train_samples: number;
  test_samples: number;
}

export interface ModelInfoResponse {
  model_type: string;
  features: string[];
  coefficients: Record<string, number>;
  intercept: number;
  metrics: ModelMetrics;
}

export interface ServiceStatusItem {
  name: string;
  key: "estimator" | "market" | "ml_model";
  url: string;
  status: "healthy" | "degraded" | "offline";
  latencyMs: number | null;
  detail?: string;
}

export interface PortalHealthResponse {
  status: "healthy" | "degraded" | "offline";
  services: {
    estimator: ServiceStatusItem;
    market: ServiceStatusItem;
    ml_model: ServiceStatusItem;
  };
  checkedAt: string;
}

export interface EstimationRecord {
  id: string;
  property_name: string;
  predicted_price: number;
  price_per_sqft: number;
  square_footage: number;
  bedrooms: number;
  bathrooms: number;
  year_built: number;
  lot_size: number;
  distance_to_city_center: number;
  school_rating: number;
  created_at: string;
  feature_contributions?: Record<string, number>;
}

export interface CompareResultItem {
  property_name: string;
  predicted_price: number;
  price_per_sqft: number;
  features: HouseFeatures;
}

export interface MarketProperty {
  id: string | number;
  property_name?: string;
  square_footage: number;
  bedrooms: number;
  bathrooms: number;
  year_built: number;
  lot_size: number;
  distance_to_city_center: number;
  school_rating: number;
  price: number;
  price_per_sqft?: number;
}

export interface BedroomSegment {
  bedrooms: number;
  count: number;
  avg_price: number;
  avg_sqft: number;
  avg_price_per_sqft: number;
}

export interface SchoolSegment {
  segment: string;
  count: number;
  avg_price: number;
  avg_rating: number;
}

export interface DecadeSegment {
  decade: string;
  count: number;
  avg_price: number;
}

export interface MarketSummary {
  total_properties: number;
  avg_price: number;
  median_price: number;
  min_price: number;
  max_price: number;
  avg_sqft: number;
  avg_price_per_sqft: number;
  avg_school_rating: number;
  by_bedrooms?: BedroomSegment[];
  by_school_rating?: SchoolSegment[];
  by_decade?: DecadeSegment[];
}

export interface MarketFilters {
  bedrooms: string;
  minPrice: string;
  maxPrice: string;
  minSqft: string;
  maxSqft: string;
  minSchoolRating: string;
  maxSchoolRating: string;
  search: string;
}

export interface WhatIfResponse {
  baseline_price: number;
  adjusted_price: number;
  price_difference: number;
  percent_change: number;
  price_per_sqft: number;
  features?: HouseFeatures;
}
