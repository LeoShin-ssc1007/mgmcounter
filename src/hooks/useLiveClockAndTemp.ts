import { useEffect, useState } from 'react';
import {
  buildOpenMeteoUrl,
  DEFAULT_WEATHER_COORDS,
  formatKioskTime,
  formatTemperatureC,
  parseOpenMeteoTemperature,
  type Coordinates,
} from '../utils/liveEnv';

const WEATHER_REFRESH_MS = 10 * 60 * 1000;
const GEOLOCATION_TIMEOUT_MS = 3500;

function getBrowserCoords(): Promise<Coordinates> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve(DEFAULT_WEATHER_COORDS);
      return;
    }

    let settled = false;
    const finish = (coords: Coordinates) => {
      if (!settled) {
        settled = true;
        resolve(coords);
      }
    };

    const timer = window.setTimeout(() => finish(DEFAULT_WEATHER_COORDS), GEOLOCATION_TIMEOUT_MS);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        window.clearTimeout(timer);
        finish({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      () => {
        window.clearTimeout(timer);
        finish(DEFAULT_WEATHER_COORDS);
      },
      {
        enableHighAccuracy: false,
        timeout: GEOLOCATION_TIMEOUT_MS,
        maximumAge: WEATHER_REFRESH_MS,
      }
    );
  });
}

export function useLiveClockAndTemp() {
  const [timeLabel, setTimeLabel] = useState<string>(() => formatKioskTime(new Date()));
  const [temperatureC, setTemperatureC] = useState<number | null>(null);

  useEffect(() => {
    const updateClock = () => setTimeLabel(formatKioskTime(new Date()));
    updateClock();
    const intervalId = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    let active = true;
    let activeController: AbortController | null = null;
    let cachedCoords: Coordinates | null = null;

    const fetchTemperature = async () => {
      try {
        if (!cachedCoords) {
          cachedCoords = await getBrowserCoords();
        }
        if (!active) return;

        activeController?.abort();
        const controller = new AbortController();
        activeController = controller;

        const response = await fetch(buildOpenMeteoUrl(cachedCoords), {
          signal: controller.signal,
        });
        if (!response.ok) return;

        const data: unknown = await response.json();
        const parsed = parseOpenMeteoTemperature(data);
        if (active && parsed !== null) {
          setTemperatureC(parsed);
        }
      } catch {
        // Keep previous valid reading (or '--°C') on transient network/abort errors.
      }
    };

    void fetchTemperature();
    const refreshId = window.setInterval(() => {
      void fetchTemperature();
    }, WEATHER_REFRESH_MS);

    return () => {
      active = false;
      activeController?.abort();
      window.clearInterval(refreshId);
    };
  }, []);

  return {
    timeLabel,
    temperatureC,
    temperatureLabel: formatTemperatureC(temperatureC),
  };
}
