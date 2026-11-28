import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';

import { AppConfig } from '@/config/app.config';
import { useBilling } from '@/core/billing/billing-context';
import { useI18n } from '@/core/i18n/i18n-context';
import { useUsage } from '@/core/usage/usage-context';

import { formatBytes } from './exif-analyzer';
import {
  CleanedPhotoItem,
  createDemoPhotoWithMockExif,
  OutputPresetId,
  pickPhotosFromDevice,
  saveCleanedImagesToLibrary,
  shareCleanedImage,
  SourcePhotoItem,
  wipePhotoExifLocally,
} from './exif-wiper-engine';

export function ToolWorkspace() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const { t } = useI18n();
  const { isPro } = useBilling();
  const { canUseFeature, consumeUse } = useUsage();

  const [photos, setPhotos] = useState<SourcePhotoItem[]>([]);
  const [preset, setPreset] = useState<OutputPresetId>('original');
  const [isProcessing, setIsProcessing] = useState(false);
  const [cleanedItems, setCleanedItems] = useState<CleanedPhotoItem[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const accent = isDark ? AppConfig.brand.primaryDark : AppConfig.brand.primary;
  const cardBg = isDark ? '#18181B' : '#FFFFFF';
  const subBg = isDark ? '#09090B' : '#F8FAFC';
  const borderColor = isDark ? '#27272A' : '#E2E8F0';
  const textPrimary = isDark ? '#F8FAFC' : '#0F172A';
  const textSecondary = isDark ? '#94A3B8' : '#64748B';

  const triggerHaptic = (success = false) => {
    if (Platform.OS === 'web') return;
    if (success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handlePickSingle = async () => {
    setFeedback(null);
    const res = await pickPhotosFromDevice({ allowMultiple: false });
    if (res.permissionDenied) {
      setFeedback(t('tool.permissionDeniedMsg'));
      return;
    }
    if (!res.canceled && res.items.length > 0) {
      triggerHaptic();
      setPhotos(res.items);
      setCleanedItems([]);
    }
  };

  const handlePickBatch = async () => {
    setFeedback(null);
    // PRO課金フック：複数枚一括選択はPRO限定
    if (!isPro) {
      triggerHaptic();
      router.push('/paywall');
      return;
    }
    const res = await pickPhotosFromDevice({ allowMultiple: true });
    if (res.permissionDenied) {
      setFeedback(t('tool.permissionDeniedMsg'));
      return;
    }
    if (!res.canceled && res.items.length > 0) {
      triggerHaptic();
      setPhotos(res.items);
      setCleanedItems([]);
    }
  };

  const handleLoadDemo = () => {
    setFeedback(null);
    triggerHaptic();
    setPhotos([createDemoPhotoWithMockExif()]);
    setCleanedItems([]);
  };

  const handleWipeExif = async () => {
    if (photos.length === 0 || isProcessing) return;
    setFeedback(null);

    // 無料枠チェック（1枚あたり1回消費、PROは無制限）
    if (!isPro) {
      const ok = await consumeUse();
      if (!ok) {
        triggerHaptic();
        router.push('/paywall');
        return;
      }
    }

    setIsProcessing(true);
    try {
      const results: CleanedPhotoItem[] = [];
      for (const item of photos) {
        const cleaned = await wipePhotoExifLocally(item, preset);
        results.push(cleaned);
      }
      setCleanedItems(results);
      triggerHaptic(true);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to process image');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveAll = async () => {
    setFeedback(null);
    const res = await saveCleanedImagesToLibrary(cleanedItems);
    if (res.ok) {
      triggerHaptic(true);
      setFeedback(t('tool.savedSuccessToast'));
    } else if (res.permissionDenied) {
      setFeedback(t('tool.permissionDeniedMsg'));
    } else if (res.error) {
      setFeedback(res.error);
    }
  };

  const primaryPhoto = photos[0] ?? null;
  const gpsCount = photos.filter((p) => p.exifReport.hasGps).length;

  const presets: {
    id: OutputPresetId;
    labelKey: 'tool.presetOriginal' | 'tool.presetSns' | 'tool.presetMarketplace';
    icon: keyof typeof Ionicons.glyphMap;
  }[] = [
    { id: 'original', labelKey: 'tool.presetOriginal', icon: 'image-outline' },
    { id: 'sns', labelKey: 'tool.presetSns', icon: 'share-social-outline' },
    { id: 'marketplace', labelKey: 'tool.presetMarketplace', icon: 'pricetag-outline' },
  ];

  const computeSavedRatio = (item: CleanedPhotoItem): string | null => {
    if (!item.originalSize || !item.cleanedSize || item.cleanedSize >= item.originalSize) {
      return null;
    }
    const pct = Math.round(((item.originalSize - item.cleanedSize) / item.originalSize) * 100);
    return pct > 0 ? `${pct}%` : null;
  };

  return (
    <View style={styles.wrapper}>
      {/* Step 1: Picker Card */}
      <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
        <View style={styles.pickerButtonsCol}>
          <Pressable
            onPress={handlePickSingle}
            style={({ pressed }) => [
              styles.primaryPickerBtn,
              { backgroundColor: accent, opacity: pressed ? 0.88 : 1 },
            ]}>
            <Ionicons name="image" size={20} color="#FFFFFF" />
            <Text style={styles.primaryPickerText}>{t('tool.pickSingleBtn')}</Text>
          </Pressable>

          <Pressable
            onPress={handlePickBatch}
            style={({ pressed }) => [
              styles.batchPickerBtn,
              {
                borderColor: accent,
                backgroundColor: isDark
                  ? AppConfig.brand.primarySoftDark
                  : AppConfig.brand.primarySoftLight,
                opacity: pressed ? 0.85 : 1,
              },
            ]}>
            <View style={styles.batchLeft}>
              <Ionicons name="images-outline" size={18} color={accent} />
              <Text style={[styles.batchPickerText, { color: textPrimary }]}>
                {t('tool.pickBatchBtn')}
              </Text>
            </View>
            <View style={[styles.proChip, { backgroundColor: accent }]}>
              <Text style={styles.proChipText}>{t('common.proBadge')}</Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.demoRow}>
          <Pressable onPress={handleLoadDemo} hitSlop={8}>
            <Text style={[styles.demoLink, { color: textSecondary }]}>{t('tool.tryDemoBtn')}</Text>
          </Pressable>
          {photos.length > 0 && (
            <Pressable
              onPress={() => {
                setPhotos([]);
                setCleanedItems([]);
                setFeedback(null);
              }}
              hitSlop={8}>
              <Text style={[styles.demoLink, { color: AppConfig.brand.danger }]}>
                {t('tool.clearSelection')}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {feedback && (
        <View style={[styles.feedbackCard, { backgroundColor: cardBg, borderColor: accent }]}>
          <Ionicons name="information-circle" size={18} color={accent} />
          <Text style={[styles.feedbackText, { color: textPrimary }]}>{feedback}</Text>
        </View>
      )}

      {/* Step 2: EXIF Inspection & Wipe Execution */}
      {primaryPhoto && (
        <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
          <View style={styles.selectedHeader}>
            <Image
              source={{ uri: primaryPhoto.uri }}
              style={styles.thumb}
              contentFit="cover"
            />
            <View style={styles.photoMetaCol}>
              <Text numberOfLines={1} style={[styles.fileName, { color: textPrimary }]}>
                {photos.length > 1
                  ? t('tool.selectedCount', { count: photos.length })
                  : primaryPhoto.fileName}
              </Text>
              <Text style={[styles.dimText, { color: textSecondary }]}>
                {primaryPhoto.width} × {primaryPhoto.height} px •{' '}
                {formatBytes(primaryPhoto.fileSize)}
              </Text>
              <Text style={[styles.dimText, { color: textSecondary }]}>
                {t('tool.tagsCountLabel', { count: primaryPhoto.exifReport.totalTagCount })}
              </Text>
            </View>
          </View>

          {/* Risk Diagnostic Box */}
          <View
            style={[
              styles.riskBox,
              {
                backgroundColor:
                  gpsCount > 0 || primaryPhoto.exifReport.riskLevel === 'high'
                    ? isDark
                      ? '#450A0A'
                      : '#FEF2F2'
                    : primaryPhoto.exifReport.riskLevel === 'medium'
                      ? isDark
                        ? '#451A03'
                        : '#FFFBEB'
                      : subBg,
                borderColor:
                  gpsCount > 0 || primaryPhoto.exifReport.riskLevel === 'high'
                    ? AppConfig.brand.danger
                    : primaryPhoto.exifReport.riskLevel === 'medium'
                      ? AppConfig.brand.warning
                      : borderColor,
              },
            ]}>
            <View style={styles.riskHeaderRow}>
              <Ionicons
                name={
                  gpsCount > 0 || primaryPhoto.exifReport.riskLevel === 'high'
                    ? 'warning'
                    : primaryPhoto.exifReport.riskLevel === 'medium'
                      ? 'alert-circle'
                      : 'shield-checkmark'
                }
                size={18}
                color={
                  gpsCount > 0 || primaryPhoto.exifReport.riskLevel === 'high'
                    ? AppConfig.brand.danger
                    : primaryPhoto.exifReport.riskLevel === 'medium'
                      ? AppConfig.brand.warning
                      : accent
                }
              />
              <Text style={[styles.riskTitle, { color: textPrimary }]}>
                {gpsCount > 0 || primaryPhoto.exifReport.riskLevel === 'high'
                  ? t('tool.riskHighBadge')
                  : primaryPhoto.exifReport.riskLevel === 'medium'
                    ? t('tool.riskMediumBadge')
                    : t('tool.riskCleanBadge')}
              </Text>
            </View>

            {primaryPhoto.exifReport.gpsDisplay && (
              <Text style={[styles.exifDetailLine, { color: textSecondary }]}>
                📍 {t('tool.gpsFoundLabel')}: {primaryPhoto.exifReport.gpsDisplay}
              </Text>
            )}
            {primaryPhoto.exifReport.deviceDisplay && (
              <Text style={[styles.exifDetailLine, { color: textSecondary }]}>
                📱 {t('tool.deviceFoundLabel')}: {primaryPhoto.exifReport.deviceDisplay}
              </Text>
            )}
            {primaryPhoto.exifReport.dateTimeDisplay && (
              <Text style={[styles.exifDetailLine, { color: textSecondary }]}>
                🕒 {t('tool.dateFoundLabel')}: {primaryPhoto.exifReport.dateTimeDisplay}
              </Text>
            )}
          </View>

          {/* Preset Selector */}
          <View style={styles.presetSection}>
            <Text style={[styles.sectionTitle, { color: textPrimary }]}>
              {t('tool.presetTitle')}
            </Text>
            {presets.map((p) => {
              const active = preset === p.id;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => setPreset(p.id)}
                  style={[
                    styles.presetRow,
                    {
                      borderColor: active ? accent : borderColor,
                      backgroundColor: active
                        ? isDark
                          ? AppConfig.brand.primarySoftDark
                          : AppConfig.brand.primarySoftLight
                        : 'transparent',
                    },
                  ]}>
                  <Ionicons name={p.icon} size={18} color={active ? accent : textSecondary} />
                  <Text
                    style={[
                      styles.presetLabel,
                      {
                        color: active ? textPrimary : textSecondary,
                        fontWeight: active ? '700' : '500',
                      },
                    ]}>
                    {t(p.labelKey)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Execute Wipe CTA */}
          <Pressable
            disabled={isProcessing}
            onPress={handleWipeExif}
            style={({ pressed }) => [
              styles.wipeBtn,
              {
                backgroundColor: canUseFeature ? accent : AppConfig.brand.warning,
                opacity: pressed || isProcessing ? 0.85 : 1,
              },
            ]}>
            {isProcessing ? (
              <>
                <ActivityIndicator color="#FFFFFF" size="small" />
                <Text style={styles.wipeBtnText}>{t('tool.wipingProgress')}</Text>
              </>
            ) : (
              <>
                <Ionicons
                  name={canUseFeature ? 'shield-checkmark' : 'lock-open'}
                  size={19}
                  color="#FFFFFF"
                />
                <Text style={styles.wipeBtnText}>
                  {canUseFeature ? t('tool.wipeActionBtn') : t('tool.limitReachedBtn')}
                </Text>
              </>
            )}
          </Pressable>
        </View>
      )}

      {/* Step 3: Clean Output Result Card */}
      {cleanedItems.length > 0 && (
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: AppConfig.brand.success }]}>
          <View style={styles.resultHeaderRow}>
            <View style={styles.resultTitleLeft}>
              <Ionicons name="checkmark-circle" size={22} color={AppConfig.brand.success} />
              <Text style={[styles.resultTitle, { color: textPrimary }]}>
                {t('tool.resultTitle')}
              </Text>
            </View>
            <View style={[styles.verifiedBadge, { backgroundColor: AppConfig.brand.success }]}>
              <Text style={styles.verifiedBadgeText}>{t('tool.resultVerifiedBadge')}</Text>
            </View>
          </View>

          {cleanedItems.slice(0, 3).map((item) => {
            const savedPct = computeSavedRatio(item);
            return (
              <View
                key={item.sourceId}
                style={[styles.resultItemRow, { backgroundColor: subBg, borderColor }]}>
                <Image source={{ uri: item.cleanedUri }} style={styles.resultThumb} contentFit="cover" />
                <View style={styles.resultMeta}>
                  <Text numberOfLines={1} style={[styles.fileName, { color: textPrimary }]}>
                    {item.fileName}
                  </Text>
                  <Text style={[styles.dimText, { color: textSecondary }]}>
                    {item.width} × {item.height} px
                  </Text>
                  {savedPct && (
                    <Text style={[styles.savedText, { color: AppConfig.brand.success }]}>
                      {t('tool.sizeSavedSummary', {
                        before: formatBytes(item.originalSize),
                        after: formatBytes(item.cleanedSize),
                        saved: savedPct,
                      })}
                    </Text>
                  )}
                </View>
              </View>
            );
          })}

          <View style={styles.exportActionsRow}>
            <Pressable
              onPress={handleSaveAll}
              style={({ pressed }) => [
                styles.saveBtn,
                { backgroundColor: accent, opacity: pressed ? 0.88 : 1 },
              ]}>
              <Ionicons
                name={Platform.OS === 'web' ? 'download-outline' : 'download'}
                size={18}
                color="#FFFFFF"
              />
              <Text style={styles.saveBtnText}>
                {Platform.OS === 'web' ? t('tool.downloadWebBtn') : t('tool.saveToPhotosBtn')}
              </Text>
            </Pressable>

            {Platform.OS !== 'web' && cleanedItems.length === 1 && (
              <Pressable
                onPress={() => shareCleanedImage(cleanedItems[0].cleanedUri)}
                style={[styles.shareBtn, { borderColor: accent }]}>
                <Ionicons name="share-outline" size={18} color={accent} />
                <Text style={[styles.shareBtnText, { color: accent }]}>{t('tool.shareBtn')}</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 16,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  pickerButtonsCol: {
    gap: 10,
  },
  primaryPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  primaryPickerText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  batchPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  batchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  batchPickerText: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  proChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginLeft: 8,
  },
  proChipText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  demoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  demoLink: {
    fontSize: 12,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  feedbackCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  feedbackText: {
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: '#CBD5E1',
  },
  photoMetaCol: {
    flex: 1,
    gap: 3,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '700',
  },
  dimText: {
    fontSize: 12,
  },
  riskBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  riskHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  riskTitle: {
    fontSize: 13,
    fontWeight: '800',
    flexShrink: 1,
  },
  exifDetailLine: {
    fontSize: 12,
    lineHeight: 18,
  },
  presetSection: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  presetLabel: {
    fontSize: 13,
    flexShrink: 1,
  },
  wipeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  wipeBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  resultHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  resultTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  resultTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  verifiedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  verifiedBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  resultItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  resultThumb: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: '#CBD5E1',
  },
  resultMeta: {
    flex: 1,
    gap: 2,
  },
  savedText: {
    fontSize: 12,
    fontWeight: '700',
  },
  exportActionsRow: {
    gap: 10,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  shareBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
