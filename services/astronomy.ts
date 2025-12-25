import { LunarDataPoint } from '../types';

/**
 * Calculates the lunar rise azimuths using a simplified ephemeris model based on J2000 epoch.
 * This ensures the phase of the cycle corresponds to actual dates.
 */
export const calculateLunarCycle = (
  startYear: number, 
  years: number, 
  latitude: number,
  stepDays: number = 1
): LunarDataPoint[] => {
  const points: LunarDataPoint[] = [];
  const totalDays = Math.floor(years * 365.25);
  
  const RAD = Math.PI / 180;
  const DEG = 180 / Math.PI;

  // J2000 Epoch: 2000-01-01 12:00 TT
  const J2000_TIME = new Date('2000-01-01T12:00:00Z').getTime();
  const MS_PER_DAY = 86400000;

  for (let d = 0; d <= totalDays; d += stepDays) {
    const date = new Date(startYear, 0, 1);
    date.setDate(date.getDate() + d);

    // Precise days since J2000
    const daysSinceJ2000 = (date.getTime() - J2000_TIME) / MS_PER_DAY;

    // Mean Longitude of Moon (L)
    // L = 218.316 + 13.176396 * d
    const L = (218.316481 + 13.176396 * daysSinceJ2000) % 360;
    const L_rad = (L * RAD);

    // Mean Longitude of Ascending Node (Omega)
    // Omega = 125.0445 - 0.052954 * d
    const Omega = (125.04452 - 0.052954 * daysSinceJ2000) % 360;
    const Omega_rad = (Omega * RAD);

    // Mean Obliquity of Ecliptic (epsilon)
    const epsilon = 23.439 - 0.0000004 * daysSinceJ2000;
    const epsilon_rad = epsilon * RAD;

    // Argument of Latitude (F) (approx distance from node)
    const F = (L - Omega) * RAD;

    // Lunar Latitude (beta) - approx 5.14 deg inclination
    const beta = 5.14 * Math.sin(F);
    const beta_rad = beta * RAD;

    // Lunar Longitude (lambda) - approx equal to Mean Longitude L
    const lambda_rad = L_rad;

    // Convert Ecliptic to Equatorial Declination
    // sin(dec) = sin(beta)cos(eps) + cos(beta)sin(eps)sin(lambda)
    const sinDec = Math.sin(beta_rad) * Math.cos(epsilon_rad) + 
                   Math.cos(beta_rad) * Math.sin(epsilon_rad) * Math.sin(lambda_rad);
    
    const currentDeclination = Math.asin(sinDec) * DEG;

    // Calculate Azimuth calculation
    const latRad = latitude * RAD;
    const cosAz = Math.sin(currentDeclination * RAD) / Math.cos(latRad);
    
    // Check visibility
    if (Math.abs(cosAz) <= 1) {
      const riseAz = Math.acos(cosAz) * DEG;
      
      points.push({
        date: date.toISOString().split('T')[0],
        timestamp: date.getTime(),
        maxAzimuth: riseAz,
        minAzimuth: 0, // Not effectively used in current viz
        declinationMax: currentDeclination
      });
    }
  }

  return points;
};

export const getAzimuthForDeclination = (declination: number, latitude: number): number => {
  const RAD = Math.PI / 180;
  const DEG = 180 / Math.PI;
  const cosAz = Math.sin(declination * RAD) / Math.cos(latitude * RAD);
  if (Math.abs(cosAz) > 1) return 0;
  return Math.acos(cosAz) * DEG;
};

/**
 * Calculates Moon phase (0-1) where 0 is new moon, 0.5 is full.
 * Used for visual rendering.
 */
export const getMoonPhase = (date: Date): number => {
  const LUNAR_MONTH = 29.530588853;
  const NEW_MOON_REF = new Date('2000-01-06T18:14:00Z').getTime();
  const diff = date.getTime() - NEW_MOON_REF;
  const phase = (diff / (1000 * 60 * 60 * 24 * LUNAR_MONTH)) % 1;
  return phase < 0 ? phase + 1 : phase;
};