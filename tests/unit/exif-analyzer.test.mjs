import assert from 'node:assert/strict';
import test from 'node:test';

import { analyzeExifMetadata, formatBytes } from '../../src/features/tool/exif-analyzer.ts';

test('analyzeExifMetadata returns clean when metadata is empty', () => {
  const report = analyzeExifMetadata(null);
  assert.equal(report.riskLevel, 'clean');
  assert.equal(report.hasGps, false);
  assert.equal(report.totalTagCount, 0);
  assert.deepEqual(report.detectedItems, []);
});

test('analyzeExifMetadata detects flat GPS and device fields as high risk', () => {
  const report = analyzeExifMetadata({
    GPSLatitude: 35.65858,
    GPSLatitudeRef: 'N',
    GPSLongitude: 139.74543,
    GPSLongitudeRef: 'E',
    Make: 'Apple',
    Model: 'iPhone 16 Pro',
    DateTimeOriginal: '2026:11:28 19:42:15',
  });
  assert.equal(report.riskLevel, 'high');
  assert.equal(report.hasGps, true);
  assert.equal(report.gpsDisplay, '35.65858, 139.74543');
  assert.equal(report.deviceDisplay, 'Apple iPhone 16 Pro');
  assert.equal(report.dateTimeDisplay, '2026:11:28 19:42:15');
});

test('analyzeExifMetadata handles iOS nested {GPS} with South/West negative signs', () => {
  const report = analyzeExifMetadata({
    '{GPS}': {
      Latitude: 33.8688,
      LatitudeRef: 'S',
      Longitude: 151.2093,
      LongitudeRef: 'W',
    },
    '{TIFF}': {
      Make: 'Apple',
      Model: 'iPhone 15',
    },
  });
  assert.equal(report.riskLevel, 'high');
  assert.equal(report.hasGps, true);
  assert.equal(report.gpsDisplay, '-33.86880, -151.20930');
  assert.equal(report.deviceDisplay, 'Apple iPhone 15');
});

test('analyzeExifMetadata classifies device-only metadata without GPS as medium risk', () => {
  const report = analyzeExifMetadata({
    Make: 'SONY',
    Model: 'ILCE-7M4',
    Software: 'Ver.2.00',
  });
  assert.equal(report.riskLevel, 'medium');
  assert.equal(report.hasGps, false);
  assert.equal(report.deviceDisplay, 'SONY ILCE-7M4');
  assert.equal(report.softwareDisplay, 'Ver.2.00');
});

test('formatBytes formats bytes, KB, and MB cleanly', () => {
  assert.equal(formatBytes(null), '—');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(3_845_120), '3.67 MB');
});
