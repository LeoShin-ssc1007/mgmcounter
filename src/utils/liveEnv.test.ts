import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildOpenMeteoUrl,
  DEFAULT_WEATHER_COORDS,
  formatKioskTime,
  formatTemperatureC,
  parseOpenMeteoTemperature,
} from './liveEnv.ts';

test('formatKioskTime pads hours and minutes to HH:mm', () => {
  assert.equal(formatKioskTime(new Date(2026, 11, 28, 9, 5, 12)), '09:05');
  assert.equal(formatKioskTime(new Date(2026, 11, 28, 14, 37, 59)), '14:37');
  assert.equal(formatKioskTime(new Date(2026, 11, 28, 0, 0, 0)), '00:00');
});

test('formatTemperatureC renders one decimal place and handles null/invalid', () => {
  assert.equal(formatTemperatureC(24), '24.0°C');
  assert.equal(formatTemperatureC(-3.26), '-3.3°C');
  assert.equal(formatTemperatureC(-0.01), '0.0°C');
  assert.equal(formatTemperatureC(null), '--°C');
  assert.equal(formatTemperatureC(Number.NaN), '--°C');
});

test('buildOpenMeteoUrl builds valid current temperature endpoint', () => {
  const url = buildOpenMeteoUrl(DEFAULT_WEATHER_COORDS);
  assert.equal(
    url,
    'https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.9780&current=temperature_2m&timezone=auto'
  );
});

test('parseOpenMeteoTemperature extracts finite temperature within valid bounds', () => {
  assert.equal(parseOpenMeteoTemperature({ current: { temperature_2m: 2.46 } }), 2.5);
  assert.equal(parseOpenMeteoTemperature({ current: { temperature_2m: -5 } }), -5);
  assert.equal(parseOpenMeteoTemperature({ current: { temperature_2m: -0.02 } }), 0);
  assert.equal(parseOpenMeteoTemperature({ current: { temperature_2m: '12' } }), null);
  assert.equal(parseOpenMeteoTemperature({ current: { temperature_2m: 99 } }), null);
  assert.equal(parseOpenMeteoTemperature(null), null);
});
