import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  LayoutAnimation,
  Platform,
  UIManager,
  Animated,
} from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import {
  verifyPrayerTimesWithAlAdhan,
  getCachedAladhanPrayerVerification,
  AlAdhanVerificationResult,
  AlAdhanMatchStatus,
  PrayerDiffItem,
} from '../lib/aladhanSyncService';
import {
  CalculationMethodKey,
  MadhabKey,
  HighLatitudeRuleKey,
  PrayerOffsets,
} from '../lib/settingsService';
import {
  SupportedLanguage,
  getTranslation,
  toArabicDigits,
} from '../lib/i18n/translations';

// En Nouvelle Architecture (Fabric), les animations de layout sont actives par défaut.
if (
  Platform.OS === 'android' &&
  !(global as any).nativeFabricUIManager &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Props {
  lat: number;
  lon: number;
  date?: Date;
  cityName?: string;
  methodKey?: CalculationMethodKey;
  madhabKey?: MadhabKey;
  highLatKey?: HighLatitudeRuleKey;
  offsets?: PrayerOffsets;
  localTimings: {
    fajr: string;
    sunrise: string;
    dhuhr: string;
    asr: string;
    maghrib: string;
    isha: string;
  };
  language?: SupportedLanguage;
}

export function AlAdhanPrayerVerificationCard({
  lat,
  lon,
  date,
  cityName,
  methodKey = 'MuslimWorldLeague',
  madhabKey = 'shafi',
  highLatKey = 'middleofthenight',
  offsets,
  localTimings,
  language = 'fr',
}: Props) {
  const { theme, isDark } = useTheme();
  const t = getTranslation(language);
  const isRTL = t.isRTL;

  const [verification, setVerification] = useState<AlAdhanVerificationResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [expanded, setExpanded] = useState<boolean>(false);
  const spinAnim = useRef(new Animated.Value(0)).current;

  // Initial load: check cache first, then run verification quietly
  const runVerification = useCallback(
    async (forceNetwork = false) => {
      if (loading) return;
      setLoading(true);

      // Animation on refresh button
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }).start(() => spinAnim.setValue(0));

      try {
        if (!forceNetwork) {
          const cached = await getCachedAladhanPrayerVerification();
          if (cached) {
            setVerification(cached);
          }
        }

        const res = await verifyPrayerTimesWithAlAdhan({
          lat,
          lon,
          date,
          cityName,
          methodKey,
          madhabKey,
          highLatKey,
          offsets,
          localTimings,
        });

        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setVerification(res);
      } catch (err) {
        console.warn('[AlAdhanCard] Error verifying:', err);
      } finally {
        setLoading(false);
      }
    },
    [lat, lon, date, cityName, methodKey, madhabKey, highLatKey, offsets, localTimings, loading, spinAnim]
  );

  useEffect(() => {
    runVerification(false);
  }, [lat, lon, methodKey, madhabKey]);

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((prev) => !prev);
  };

  const getStatusBadge = (status?: AlAdhanMatchStatus, maxDiff?: number) => {
    switch (status) {
      case 'exact_match':
        return {
          label: t.aladhanExactMatch,
          color: theme.emerald,
          bg: isDark ? 'rgba(16, 185, 129, 0.16)' : 'rgba(16, 185, 129, 0.10)',
          borderColor: isDark ? 'rgba(16, 185, 129, 0.35)' : 'rgba(16, 185, 129, 0.25)',
          icon: 'checkmark-circle' as const,
        };
      case 'slight_diff':
        return {
          label: `${t.aladhanSlightDiff} (±${isRTL ? toArabicDigits(maxDiff) : maxDiff} min)`,
          color: '#F59E0B',
          bg: isDark ? 'rgba(245, 158, 11, 0.16)' : 'rgba(245, 158, 11, 0.10)',
          borderColor: isDark ? 'rgba(245, 158, 11, 0.35)' : 'rgba(245, 158, 11, 0.25)',
          icon: 'information-circle' as const,
        };
      case 'divergent':
        return {
          label: `${t.aladhanDivergent} (±${isRTL ? toArabicDigits(maxDiff) : maxDiff} min)`,
          color: '#EF4444',
          bg: isDark ? 'rgba(239, 68, 68, 0.16)' : 'rgba(239, 68, 68, 0.10)',
          borderColor: isDark ? 'rgba(239, 68, 68, 0.35)' : 'rgba(239, 68, 68, 0.25)',
          icon: 'alert-circle' as const,
        };
      case 'offline_fallback':
      default:
        return {
          label: t.aladhanOffline,
          color: '#38BDF8',
          bg: isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(2, 132, 199, 0.10)',
          borderColor: isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(2, 132, 199, 0.25)',
          icon: 'cloud-offline' as const,
        };
    }
  };

  const statusBadge = getStatusBadge(verification?.status, verification?.maxDiffMinutes);

  const formatLastSync = (ts?: number) => {
    if (!ts) return '--:--';
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const timeStr = `${hh}:${mm}`;
    return isRTL ? toArabicDigits(timeStr) : timeStr;
  };

  const renderDiffBadge = (diff: number) => {
    if (diff === 0) {
      return (
        <View style={[styles.diffTag, { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.18)' : 'rgba(16, 185, 129, 0.10)' }]}>
          <Text style={[styles.diffTagText, { color: theme.emerald }]}>
            {isRTL ? '٠ د' : '0 min'}
          </Text>
        </View>
      );
    }
    const sign = diff > 0 ? '+' : '';
    const diffStr = `${sign}${diff} min`;
    const isSlight = Math.abs(diff) <= 2;
    const color = isSlight ? '#F59E0B' : '#EF4444';
    const bg = isDark
      ? isSlight ? 'rgba(245, 158, 11, 0.18)' : 'rgba(239, 68, 68, 0.18)'
      : isSlight ? 'rgba(245, 158, 11, 0.10)' : 'rgba(239, 68, 68, 0.10)';

    return (
      <View style={[styles.diffTag, { backgroundColor: bg }]}>
        <Text style={[styles.diffTagText, { color }]}>
          {isRTL ? toArabicDigits(diffStr) : diffStr}
        </Text>
      </View>
    );
  };

  return (
    <View
      style={[
        styles.cardContainer,
        {
          backgroundColor: theme.card,
          borderColor: theme.cardBorder,
        },
      ]}
    >
      {/* Header bar */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={toggleExpand}
        style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}
      >
        <View style={[styles.headerLeft, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.apiIconBadge, { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.10)' }]}>
            <MaterialCommunityIcons name="cloud-check" size={20} color={theme.emerald} />
          </View>
          <View style={isRTL ? { alignItems: 'flex-end' } : {}}>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              {t.aladhanVerificationTitle}
            </Text>
            <Text style={[styles.sub, { color: theme.textMuted }]}>
              {t.aladhanVerificationSub}
            </Text>
          </View>
        </View>

        <View style={[styles.headerRight, isRTL && { flexDirection: 'row-reverse' }]}>
          <TouchableOpacity
            style={[styles.refreshBtn, { backgroundColor: theme.cardAlt }]}
            onPress={() => runVerification(true)}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color={theme.emerald} />
            ) : (
              <Feather name="refresh-cw" size={14} color={theme.textPrimary} />
            )}
          </TouchableOpacity>
          <Feather
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={theme.textMuted}
            style={{ marginLeft: 4 }}
          />
        </View>
      </TouchableOpacity>

      {/* Main Status Pill */}
      <View style={[styles.statusBanner, isRTL && { flexDirection: 'row-reverse' }, { backgroundColor: statusBadge.bg, borderColor: statusBadge.borderColor }]}>
        <Ionicons name={statusBadge.icon} size={16} color={statusBadge.color} />
        <Text style={[styles.statusText, { color: statusBadge.color }]}>
          {statusBadge.label}
        </Text>
      </View>

      {/* Expandable Comparison Content */}
      {expanded && (
        <View style={styles.expandedSection}>
          {/* Table Header */}
          <View style={[styles.tableHeaderRow, isRTL && { flexDirection: 'row-reverse' }, { borderBottomColor: theme.border }]}>
            <Text style={[styles.thCell, { flex: 2, textAlign: isRTL ? 'right' : 'left', color: theme.textMuted }]}>
              {isRTL ? 'الصلاة' : 'Prière'}
            </Text>
            <Text style={[styles.thCell, { flex: 1.5, textAlign: 'center', color: theme.textMuted }]}>
              {t.aladhanLocalHeader}
            </Text>
            <Text style={[styles.thCell, { flex: 1.5, textAlign: 'center', color: theme.textMuted }]}>
              {t.aladhanApiHeader}
            </Text>
            <Text style={[styles.thCell, { flex: 1.2, textAlign: 'center', color: theme.textMuted }]}>
              {t.aladhanDiffHeader}
            </Text>
          </View>

          {/* Rows */}
          {verification?.differences?.map((item: PrayerDiffItem) => {
            const prayerName =
              language === 'ar' ? item.nameAr : language === 'en' ? item.nameEn : item.nameFr;

            return (
              <View
                key={item.key}
                style={[
                  styles.tableBodyRow,
                  isRTL && { flexDirection: 'row-reverse' },
                  { borderBottomColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' },
                ]}
              >
                <View style={[styles.tdPrayerBox, { flex: 2 }, isRTL && { alignItems: 'flex-end' }]}>
                  <Text style={[styles.tdPrayerName, { color: theme.textPrimary }]}>
                    {prayerName}
                  </Text>
                </View>

                <Text style={[styles.tdTime, { flex: 1.5, color: theme.textPrimary }]}>
                  {isRTL ? toArabicDigits(item.localTime) : item.localTime}
                </Text>

                <Text style={[styles.tdTime, { flex: 1.5, color: theme.textSecondary }]}>
                  {isRTL ? toArabicDigits(item.onlineTime) : item.onlineTime}
                </Text>

                <View style={[styles.tdDiffBox, { flex: 1.2 }]}>
                  {renderDiffBadge(item.diffMinutes)}
                </View>
              </View>
            );
          })}

          {/* Footer Metadata */}
          <View style={[styles.footerMeta, isRTL && { flexDirection: 'row-reverse' }, { borderTopColor: theme.border }]}>
            <View style={[styles.metaItem, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.metaLabel, { color: theme.textMuted }]}>
                {t.aladhanMethodServer}
              </Text>
              <Text style={[styles.metaValue, { color: theme.textSecondary }]} numberOfLines={1}>
                {verification?.serverMethodName || 'Muslim World League'}
              </Text>
            </View>

            <View style={[styles.metaItem, isRTL && { alignItems: 'flex-start' }]}>
              <Text style={[styles.metaLabel, { color: theme.textMuted }]}>
                {t.aladhanLastSync}
              </Text>
              <Text style={[styles.metaValue, { color: theme.textSecondary }]}>
                {formatLastSync(verification?.lastSyncTimestamp)} · {verification?.serverTimezone || 'UTC'}
              </Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginTop: 12,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  apiIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  sub: {
    fontSize: 10.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    marginTop: 1,
  },
  refreshBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  expandedSection: {
    marginTop: 12,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  thCell: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  tableBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  tdPrayerBox: {
    justifyContent: 'center',
  },
  tdPrayerName: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  tdTime: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  tdDiffBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  diffTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  diffTagText: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  footerMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  metaItem: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 9.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  metaValue: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    marginTop: 1,
  },
});
