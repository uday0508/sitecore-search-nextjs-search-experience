/**
 * Geo search (radius + polygon).
 *
 * ⚠️ REQUIRES CEC CONFIGURATION:
 *   1. Entity attribute must be typed "geo" in the CEC schema.
 *   2. Widget must have geo filter enabled.
 *   3. Requires user location (browser Geolocation API or IP lookup).
 */

export type GeoFilter = {
  type: 'geo';
  radius: number;
  unit: 'km' | 'mi';
  center: { lat: number; lon: number };
};

export function buildGeoFilter(
  lat: number,
  lon: number,
  radiusKm: number,
): GeoFilter {
  return {
    type: 'geo',
    radius: radiusKm,
    unit: 'km',
    center: { lat, lon },
  };
}

/**
 * TODO: after CEC config, attach to the widget:
 *   (widget as any).geo = buildGeoFilter(userLat, userLon, 25);
 */