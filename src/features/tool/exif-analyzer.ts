/**
 * PureShot EXIF Wiper — On-Device EXIF Metadata Analyzer
 *
 * 画像に埋め込まれたGPS座標・撮影端末・撮影日時などのプライバシーリスクを
 * 100%端末ローカルで解析・構造化します。
 */

export type PrivacyRiskLevel = 'high' | 'medium' | 'clean';

export interface ParsedExifReport {
  riskLevel: PrivacyRiskLevel;
  hasGps: boolean;
  gpsDisplay: string | null;
  deviceDisplay: string | null;
  dateTimeDisplay: string | null;
  softwareDisplay: string | null;
  totalTagCount: number;
  detectedItems: string[];
}

function toFiniteNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const parsed = Number.parseFloat(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function extractCoordinates(exif: Record<string, unknown>): string | null {
  // Direct numeric keys or nested {GPS} dictionary on iOS
  const gpsObj =
    typeof exif['{GPS}'] === 'object' && exif['{GPS}'] !== null
      ? (exif['{GPS}'] as Record<string, unknown>)
      : exif;

  const rawLat = toFiniteNumber(exif.GPSLatitude ?? gpsObj.Latitude ?? gpsObj.GPSLatitude);
  const rawLng = toFiniteNumber(exif.GPSLongitude ?? gpsObj.Longitude ?? gpsObj.GPSLongitude);

  if (rawLat === null || rawLng === null) return null;

  const latRef = String(exif.GPSLatitudeRef ?? gpsObj.LatitudeRef ?? 'N').toUpperCase();
  const lngRef = String(exif.GPSLongitudeRef ?? gpsObj.LongitudeRef ?? 'E').toUpperCase();

  const signedLat = latRef === 'S' && rawLat > 0 ? -rawLat : rawLat;
  const signedLng = lngRef === 'W' && rawLng > 0 ? -rawLng : rawLng;

  return `${signedLat.toFixed(5)}, ${signedLng.toFixed(5)}`;
}

export function analyzeExifMetadata(
  exif: Record<string, unknown> | null | undefined
): ParsedExifReport {
  if (!exif || Object.keys(exif).length === 0) {
    return {
      riskLevel: 'clean',
      hasGps: false,
      gpsDisplay: null,
      deviceDisplay: null,
      dateTimeDisplay: null,
      softwareDisplay: null,
      totalTagCount: 0,
      detectedItems: [],
    };
  }

  const tiffObj =
    typeof exif['{TIFF}'] === 'object' && exif['{TIFF}'] !== null
      ? (exif['{TIFF}'] as Record<string, unknown>)
      : {};
  const exifSubObj =
    typeof exif['{Exif}'] === 'object' && exif['{Exif}'] !== null
      ? (exif['{Exif}'] as Record<string, unknown>)
      : {};

  const gpsDisplay = extractCoordinates(exif);
  const hasGps = gpsDisplay !== null;

  const make = String(exif.Make ?? tiffObj.Make ?? '').trim();
  const model = String(exif.Model ?? tiffObj.Model ?? '').trim();
  const lens = String(exif.LensModel ?? exifSubObj.LensModel ?? '').trim();
  const deviceParts = [make, model].filter(Boolean).join(' ');
  const deviceDisplay = deviceParts
    ? lens
      ? `${deviceParts} (${lens})`
      : deviceParts
    : lens || null;

  const rawDate = String(
    exif.DateTimeOriginal ??
      exifSubObj.DateTimeOriginal ??
      exif.DateTime ??
      tiffObj.DateTime ??
      ''
  ).trim();
  const dateTimeDisplay = rawDate.length > 0 ? rawDate : null;

  const rawSoftware = String(exif.Software ?? tiffObj.Software ?? '').trim();
  const softwareDisplay = rawSoftware.length > 0 ? rawSoftware : null;

  const detectedItems: string[] = [];
  if (hasGps && gpsDisplay) detectedItems.push(`GPS: ${gpsDisplay}`);
  if (deviceDisplay) detectedItems.push(deviceDisplay);
  if (dateTimeDisplay) detectedItems.push(dateTimeDisplay);
  if (softwareDisplay) detectedItems.push(softwareDisplay);

  const totalTagCount = Object.keys(exif).length;
  const riskLevel: PrivacyRiskLevel = hasGps
    ? 'high'
    : detectedItems.length > 0 || totalTagCount > 3
      ? 'medium'
      : 'clean';

  return {
    riskLevel,
    hasGps,
    gpsDisplay,
    deviceDisplay,
    dateTimeDisplay,
    softwareDisplay,
    totalTagCount,
    detectedItems,
  };
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
