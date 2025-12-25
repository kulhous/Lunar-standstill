
export interface LunarDataPoint {
  date: string;
  timestamp: number;
  maxAzimuth: number; // Northernmost moonrise azimuth
  minAzimuth: number; // Southernmost moonrise azimuth
  declinationMax: number;
}

export interface Location {
  latitude: number;
  longitude: number;
  name: string;
}

export interface InsightResponse {
  summary: string;
  facts: string[];
}
