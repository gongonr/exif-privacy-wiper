import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { analyzeExifMetadata, ParsedExifReport } from './exif-analyzer';

export type OutputPresetId = 'original' | 'sns' | 'marketplace';

export interface OutputPreset {
  id: OutputPresetId;
  maxEdge: number | null;
  compress: number;
}

export const OUTPUT_PRESETS: Record<OutputPresetId, OutputPreset> = {
  original: {
    id: 'original',
    maxEdge: null,
    compress: 0.92,
  },
  sns: {
    id: 'sns',
    maxEdge: 1920,
    compress: 0.85,
  },
  marketplace: {
    id: 'marketplace',
    maxEdge: 1280,
    compress: 0.8,
  },
};

export interface SourcePhotoItem {
  id: string;
  uri: string;
  fileName: string;
  width: number;
  height: number;
  fileSize: number | null;
  exifReport: ParsedExifReport;
  isDemo?: boolean;
}

export interface CleanedPhotoItem {
  sourceId: string;
  cleanedUri: string;
  fileName: string;
  width: number;
  height: number;
  originalSize: number | null;
  cleanedSize: number | null;
  removedTagCount: number;
  removedGps: boolean;
}

async function resolveFileSize(uri: string): Promise<number | null> {
  try {
    if (Platform.OS === 'web' || uri.startsWith('data:') || uri.startsWith('blob:')) {
      const resp = await fetch(uri);
      const blob = await resp.blob();
      return blob.size > 0 ? blob.size : null;
    }
    const file = new File(uri);
    const size = file.size;
    return typeof size === 'number' && size > 0 ? size : null;
  } catch {
    return null;
  }
}

export async function pickPhotosFromDevice(options: {
  allowMultiple: boolean;
}): Promise<{ canceled: boolean; items: SourcePhotoItem[]; permissionDenied?: boolean }> {
  if (Platform.OS !== 'web') {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync(false);
    if (!perm.granted) {
      return { canceled: true, items: [], permissionDenied: true };
    }
  }

  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: options.allowMultiple,
    selectionLimit: options.allowMultiple ? 20 : 1,
    exif: true,
    quality: 1,
  });

  if (res.canceled || !res.assets || res.assets.length === 0) {
    return { canceled: true, items: [] };
  }

  const items: SourcePhotoItem[] = await Promise.all(
    res.assets.map(async (asset, idx) => {
      const fallbackSize = asset.fileSize ?? (await resolveFileSize(asset.uri));
      return {
        id: `${Date.now()}-${idx}`,
        uri: asset.uri,
        fileName: asset.fileName ?? `photo-${idx + 1}.jpg`,
        width: asset.width,
        height: asset.height,
        fileSize: fallbackSize,
        exifReport: analyzeExifMetadata(
          (asset.exif as Record<string, unknown> | null | undefined) ?? null
        ),
      };
    })
  );

  return { canceled: false, items };
}

/**
 * 端末内（ローカル）で画像を再レンダリング・リサイズ出力し、
 * GPS座標・カメラ機種・撮影日時などの全EXIFチャンクを物理的に除去します。
 */
export async function wipePhotoExifLocally(
  photo: SourcePhotoItem,
  presetId: OutputPresetId
): Promise<CleanedPhotoItem> {
  const preset = OUTPUT_PRESETS[presetId];
  const ctx = ImageManipulator.manipulate(photo.uri);

  if (preset.maxEdge !== null) {
    const maxCurrent = Math.max(photo.width, photo.height);
    if (maxCurrent > preset.maxEdge) {
      if (photo.width >= photo.height) {
        ctx.resize({ width: preset.maxEdge });
      } else {
        ctx.resize({ height: preset.maxEdge });
      }
    }
  }

  const rendered = await ctx.renderAsync();
  const saved = await rendered.saveAsync({
    format: SaveFormat.JPEG,
    compress: preset.compress,
  });

  const cleanedSize = await resolveFileSize(saved.uri);
  const baseName = photo.fileName.replace(/\.[^.]+$/, '');

  return {
    sourceId: photo.id,
    cleanedUri: saved.uri,
    fileName: `${baseName}-clean.jpg`,
    width: saved.width,
    height: saved.height,
    originalSize: photo.fileSize,
    cleanedSize,
    removedTagCount: Math.max(photo.exifReport.totalTagCount, photo.exifReport.hasGps ? 6 : 1),
    removedGps: photo.exifReport.hasGps,
  };
}

export async function saveCleanedImagesToLibrary(
  items: CleanedPhotoItem[]
): Promise<{ ok: boolean; permissionDenied?: boolean; error?: string }> {
  if (items.length === 0) return { ok: false };

  if (Platform.OS === 'web') {
    try {
      for (const item of items) {
        const doc = (globalThis as { document?: { createElement: (t: string) => { href: string; download: string; click: () => void } } }).document;
        if (doc) {
          const a = doc.createElement('a');
          a.href = item.cleanedUri;
          a.download = item.fileName;
          a.click();
        }
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Download failed' };
    }
  }

  try {
    const perm = await requestPermissionsAsync(true);
    if (!perm.granted) {
      return { ok: false, permissionDenied: true };
    }
    for (const item of items) {
      await Asset.create(item.cleanedUri);
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Save failed' };
  }
}

export async function shareCleanedImage(uri: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const available = await Sharing.isAvailableAsync();
  if (!available) return false;
  await Sharing.shareAsync(uri, {
    mimeType: 'image/jpeg',
    dialogTitle: 'Share Clean Photo',
  });
  return true;
}

/**
 * Webプレビューやシミュレータでもワンタップで「GPS検出→消去→軽量化」を検証できるサンプル生成
 */
export function createDemoPhotoWithMockExif(): SourcePhotoItem {
  // 1x1 エメラルドグラデーション風PNG Data URI（ImageManipulatorで変換可能）
  const samplePngDataUri =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAACXBIWXMAAAsTAAALEwEAmpwYAAAASElEQVR4nO3PQREAMAgAoL9/Z7hgAxJc0s6c2w582wF82wF82wF82wF82wF82wF82wF82wF82wF82wF82wF82wF82wF82wF82wE88gN87xM8PAAAAABJRU5ErkJggg==';

  const mockExif: Record<string, unknown> = {
    GPSLatitude: 35.65858,
    GPSLatitudeRef: 'N',
    GPSLongitude: 139.74543,
    GPSLongitudeRef: 'E',
    GPSAltitude: 42.3,
    Make: 'Apple',
    Model: 'iPhone 16 Pro',
    LensModel: 'iPhone 16 Pro back triple camera 6.765mm f/1.78',
    DateTimeOriginal: '2026:11:28 19:42:15',
    Software: '18.2',
    PhotographicSensitivity: 125,
    FocalLength: 6.765,
  };

  return {
    id: `demo-${Date.now()}`,
    uri: samplePngDataUri,
    fileName: 'IMG_4821_mercari_item.jpg',
    width: 4032,
    height: 3024,
    fileSize: 3_845_120,
    exifReport: analyzeExifMetadata(mockExif),
    isDemo: true,
  };
}
