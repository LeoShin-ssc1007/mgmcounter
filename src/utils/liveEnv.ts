export interface Coordinates {
  latitude: number;
  longitude: number;
}

// Fallback location (Seoul) used when browser geolocation is unavailable or denied.
export const DEFAULT_WEATHER_COORDS: Coordinates = {
  latitude: 37.5665,
  longitude: 126.978,
};

export function formatKioskTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatTemperatureC(tempC: number | null): string {
  if (tempC === null || !Number.isFinite(tempC)) {
    return '--°C';
  }
  const rounded = Math.round(tempC * 10) / 10;
  // Normalize -0 to 0
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  return `${normalized.toFixed(1)}°C`;
}

export function buildOpenMeteoUrl(coords: Coordinates): string {
  const lat = coords.latitude.toFixed(4);
  const lon = coords.longitude.toFixed(4);
  return `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m&timezone=auto`;
}

export function parseOpenMeteoTemperature(payload: unknown): number | null {
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  const current = (payload as { current?: unknown }).current;
  if (!current || typeof current !== 'object') {
    return null;
  }
  const raw = (current as { temperature_2m?: unknown }).temperature_2m;
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return null;
  }
  if (raw < -60 || raw > 60) {
    return null;
  }
  const rounded = Math.round(raw * 10) / 10;
  return Object.is(rounded, -0) ? 0 : rounded;
}
