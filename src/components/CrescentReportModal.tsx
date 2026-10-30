import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  Share,
  Platform,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
import { GoldBorderCard } from './GoldBorderCard';
import { CrescentVisibilityResult, generateCrescentReportText } from '../lib/crescentVisibility';
import { toArabicDigits } from '../lib/i18n/translations';

interface CrescentReportModalProps {
  visible: boolean;
  onClose: () => void;
  locationName: string;
  lat: number;
  lon: number;
  elevationM?: number;
  timezoneLabel?: string;
  offsetMinutes?: number;
  timeZone?: string;
  date: Date;
  hijriDay: number;
  hijriMonthName: string;
  hijriYear: number;
  crescent: CrescentVisibilityResult;
  language?: string;
  mode?: 'local' | 'kaaba';
  weatherSource?: 'makkah' | 'stale' | 'none';
}

export const CrescentReportModal: React.FC<CrescentReportModalProps> = ({
  visible,
  onClose,
  locationName,
  lat,
  lon,
  elevationM = 10,
  timezoneLabel = 'UTC+0',
  offsetMinutes = 0,
  timeZone,
  date,
  hijriDay,
  hijriMonthName,
  hijriYear,
  crescent,
  language = 'fr',
  mode = 'local',
  weatherSource = 'none',
}) => {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';

  // Génération dynamique et temps réel du rapport complet
  const fullReportText = useMemo(() => {
    return generateCrescentReportText({
      locationName,
      lat,
      lon,
      elevationM,
      timezoneLabel,
      offsetMinutes,
      timeZone,
      date,
      hijriDay,
      hijriMonthName,
      hijriYear,
      result: crescent,
      lang: language,
      mode,
      weatherSource,
    });
  }, [
    mode,
    weatherSource,
    locationName,
    lat,
    lon,
    elevationM,
    timezoneLabel,
    offsetMinutes,
    timeZone,
    date,
    hijriDay,
    hijriMonthName,
    hijriYear,
    crescent,
    language,
  ]);

  const handleShare = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      const shareTitle = isRTL
        ? `تقرير رصد هلال أول الشهر — ${locationName}`
        : language === 'en'
        ? `Crescent Observation Report — ${locationName}`
        : `Rapport d'observation du Hilal — ${locationName}`;

      await Share.share({
        message: fullReportText,
        title: shareTitle,
      });
    } catch (error) {
      console.warn('[CrescentReportModal] Erreur lors du partage:', error);
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={24}
            glow={true}
            innerBackgroundColor={isDark ? '#1C1E22' : '#F3EFEA'}
            contentStyle={styles.modalCard}
          >
            {/* Header */}
            <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.headerTitleWrap, isRTL && { alignItems: 'flex-end' }]}>
                <View style={[styles.titleIconRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <MaterialCommunityIcons name="moon-waxing-crescent" size={20} color={theme.emerald} />
                  <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                    {isRTL
                      ? 'تقرير رصد الهلال'
                      : language === 'en'
                      ? 'Crescent Observation Report'
                      : 'Rapport d\'observation du Hilal'}
                  </Text>
                </View>
                <Text style={[styles.modalSubtitle, { color: theme.textSecondary }]}>
                  {locationName} • {isRTL ? `${toArabicDigits(hijriDay)} ${hijriMonthName} ${toArabicDigits(hijriYear)} هـ` : `${hijriDay} ${hijriMonthName} ${hijriYear} H`}
                </Text>
              </View>

              <TouchableOpacity
                onPress={onClose}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                style={[styles.closeBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }]}
              >
                <Ionicons name="close" size={18} color={theme.textPrimary} />
              </TouchableOpacity>
            </View>

            {/* Scrollable Content */}
            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Badge de statut & critère canonique */}
              <View
                style={[
                  styles.statusBanner,
                  {
                    backgroundColor: crescent.isVisible
                      ? theme.emeraldMuted
                      : isDark
                      ? 'rgba(239, 68, 68, 0.15)'
                      : 'rgba(239, 68, 68, 0.08)',
                    borderColor: crescent.isVisible ? theme.borderGold : '#EF4444',
                  },
                ]}
              >
                <View style={[styles.statusIconRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons
                    name={crescent.isVisible ? 'checkmark-circle' : 'close-circle'}
                    size={16}
                    color={crescent.isVisible ? theme.emerald : '#EF4444'}
                  />
                  <Text
                    style={[
                      styles.statusTitle,
                      { color: crescent.isVisible ? theme.emerald : '#EF4444' },
                    ]}
                  >
                    {crescent.statusText}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.criterionSub,
                    {
                      color: crescent.isVisible
                        ? theme.emerald
                        : isDark
                        ? '#F87171'
                        : '#DC2626',
                      textAlign: isRTL ? 'right' : 'left',
                    },
                  ]}
                >
                  {isRTL ? 'المعيار: ' : 'Critère : '}
                  {crescent.criterionText}
                </Text>
              </View>

              {/* Grille 2x2 des 4 paramètres clés au coucher du soleil */}
              <View style={styles.gridContainer}>
                {/* 1. Hauteur */}
                <View style={[styles.gridTile, { backgroundColor: isDark ? '#141518' : '#EAE5DE', borderColor: theme.cardBorder }]}>
                  <Text style={[styles.tileLabel, { color: theme.textSecondary }]}>
                    {isRTL ? 'الارتفاع' : language === 'en' ? 'Altitude' : 'Hauteur'}
                  </Text>
                  <Text style={[styles.tileValue, { color: theme.textPrimary }]}>
                    {isRTL ? `${toArabicDigits(crescent.altitudeDeg)}°` : crescent.altitudeStr}
                  </Text>
                  <Text style={[styles.tileSub, { color: theme.textMuted }]}>
                    {isRTL ? 'عند الغروب' : 'au coucher'}
                  </Text>
                </View>

                {/* 2. Élongation */}
                <View style={[styles.gridTile, { backgroundColor: isDark ? '#141518' : '#EAE5DE', borderColor: theme.cardBorder }]}>
                  <Text style={[styles.tileLabel, { color: theme.textSecondary }]}>
                    {isRTL ? 'الاستطالة' : language === 'en' ? 'Elongation' : 'Élongation'}
                  </Text>
                  <Text style={[styles.tileValue, { color: theme.textPrimary }]}>
                    {isRTL ? `${toArabicDigits(crescent.elongationDeg)}°` : crescent.elongationStr}
                  </Text>
                  <Text style={[styles.tileSub, { color: theme.textMuted }]}>
                    {crescent.danjonPassed ? (isRTL ? 'فوق دانجون' : '≥ 7° Danjon') : (isRTL ? 'تحت دانجون' : '< 7° Danjon')}
                  </Text>
                </View>

                {/* 3. Séjour / Lag */}
                <View style={[styles.gridTile, { backgroundColor: isDark ? '#141518' : '#EAE5DE', borderColor: theme.cardBorder }]}>
                  <Text style={[styles.tileLabel, { color: theme.textSecondary }]}>
                    {isRTL ? 'المكث' : language === 'en' ? 'Lag' : 'Séjour'}
                  </Text>
                  <Text style={[styles.tileValue, { color: theme.textPrimary }]}>
                    {isRTL ? `${toArabicDigits(crescent.lagMinutes)} د` : `${crescent.lagMinutes} min`}
                  </Text>
                  <Text style={[styles.tileSub, { color: theme.textMuted }]}>
                    {crescent.lagMinutes <= 0
                      ? isRTL ? 'قبل الشمس' : 'avant Soleil'
                      : isRTL ? 'بعد الشمس' : 'après Soleil'}
                  </Text>
                </View>

                {/* 4. Inclinaison cornes */}
                <View style={[styles.gridTile, { backgroundColor: isDark ? '#141518' : '#EAE5DE', borderColor: theme.cardBorder }]}>
                  <Text style={[styles.tileLabel, { color: theme.textSecondary }]}>
                    {isRTL ? 'ميل القرنين' : language === 'en' ? 'Cusp Tilt' : 'Inclinaison'}
                  </Text>
                  <Text style={[styles.tileValue, { color: theme.textPrimary }]}>
                    {isRTL ? `${toArabicDigits(crescent.crescentTiltDeg)}°` : crescent.crescentTiltStr}
                  </Text>
                  <Text style={[styles.tileSub, { color: theme.textMuted }]}>
                    Meeus / XEphem
                  </Text>
                </View>
              </View>

              {/* Aperçu formaté du rapport complet */}
              <View style={styles.previewSection}>
                <View style={[styles.previewHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="document-text-outline" size={14} color={theme.gold} />
                  <Text style={[styles.previewTitle, { color: theme.gold }]}>
                    {isRTL ? 'نص التقرير الفلكي الرسمي' : 'Texte complet du rapport'}
                  </Text>
                </View>
                <View
                  style={[
                    styles.reportBox,
                    {
                      backgroundColor: isDark ? '#111215' : '#E8E3DB',
                      borderColor: theme.cardBorder,
                    },
                  ]}
                >
                  <Text
                    selectable={true}
                    style={[
                      styles.reportMonoText,
                      {
                        color: theme.textPrimary,
                        textAlign: isRTL ? 'right' : 'left',
                        writingDirection: isRTL ? 'rtl' : 'ltr',
                      },
                    ]}
                  >
                    {fullReportText}
                  </Text>
                </View>
              </View>
            </ScrollView>

            {/* Footer Actions */}
            <View style={[styles.footerRow, isRTL && { flexDirection: 'row-reverse' }]}>
              {/* Bouton Partager le rapport (Principal) */}
              <TouchableOpacity
                style={[styles.shareBtn, { backgroundColor: theme.emerald, borderColor: theme.borderGold }]}
                onPress={handleShare}
                activeOpacity={0.8}
              >
                <Ionicons name="share-social-outline" size={17} color="#F2E7D2" />
                <Text style={styles.shareBtnText}>
                  {isRTL
                    ? 'مشاركة التقرير'
                    : language === 'en'
                    ? 'Share Report'
                    : 'Partager le rapport'}
                </Text>
              </TouchableOpacity>

              {/* Bouton Fermer */}
              <TouchableOpacity
                style={[styles.dismissFooterBtn, { borderColor: theme.cardBorder, backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)' }]}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Text style={[styles.dismissFooterBtnText, { color: theme.textSecondary }]}>
                  {isRTL ? 'إغلاق' : language === 'en' ? 'Close' : 'Fermer'}
                </Text>
              </TouchableOpacity>
            </View>
          </GoldBorderCard>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 32,
  },
  sheetContainer: {
    width: '100%',
    maxHeight: '92%',
  },
  modalCard: {
    padding: 18,
    borderRadius: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTitleWrap: {
    flex: 1,
  },
  titleIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  modalSubtitle: {
    fontSize: 12,
    fontFamily: 'Outfit_400Regular',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  scrollArea: {
    maxHeight: 460,
  },
  scrollContent: {
    paddingBottom: 10,
  },
  statusBanner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14,
  },
  statusIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  statusTitle: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  criterionSub: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  gridTile: {
    flex: 1,
    minWidth: '46%',
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  tileLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
    marginBottom: 2,
  },
  tileValue: {
    fontSize: 17,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  tileSub: {
    fontSize: 10,
    fontFamily: 'Outfit_400Regular',
    marginTop: 2,
  },
  previewSection: {
    marginTop: 4,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  previewTitle: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  reportBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  reportMonoText: {
    fontSize: 11,
    lineHeight: 16,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  shareBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  shareBtnText: {
    color: '#F2E7D2',
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  dismissFooterBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dismissFooterBtnText: {
    fontSize: 13,
    fontFamily: 'Outfit_500Medium',
  },
});
