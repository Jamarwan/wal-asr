import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  Share,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { useTheme } from '../../theme/ThemeContext';
import { GoldBorderCard } from '../GoldBorderCard';
import { getSurahMeta } from '../../quran/surahsCatalog';
import { formatQuranReference } from '../../lib/i18n/translations';

interface VerseShareModalProps {
  visible: boolean;
  surahNumber: number;
  ayahNumber: number;
  arabicText: string;
  translationFr?: string;
  translationEn?: string;
  language?: string;
  onClose: () => void;
}

type CardThemeKey = 'dark' | 'emerald' | 'cream';
type ShareMode = 'image' | 'text';

export const VerseShareModal: React.FC<VerseShareModalProps> = ({
  visible,
  surahNumber,
  ayahNumber,
  arabicText,
  translationFr,
  translationEn,
  language = 'fr',
  onClose,
}) => {
  const { theme, isDark } = useTheme();
  const [shareMode, setShareMode] = useState<ShareMode>('image');
  const [cardTheme, setCardTheme] = useState<CardThemeKey>('dark');
  const [includeTranslation, setIncludeTranslation] = useState<boolean>(true);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);

  const cardRef = useRef<View>(null);
  const surahMeta = getSurahMeta(surahNumber);
  const isRTL = language === 'ar';
  const verseReference = formatQuranReference(surahNumber, ayahNumber, isRTL);
  const effectiveTranslation = language === 'ar'
    ? ''
    : ((language === 'en' ? translationEn : translationFr) || translationFr || translationEn || '');
  const hasEffectiveTranslation = Boolean(effectiveTranslation);

  const themeColors = {
    dark: {
      bg: '#14161A',
      cardBg: '#1C1E22',
      border: '#CFAE68',
      arabicText: '#F2E7D2',
      translationText: '#C9CDD4',
      badgeBg: '#0f4d44',
      badgeText: '#F2E7D2',
      subText: '#9CA3AF',
    },
    emerald: {
      bg: '#0A2621',
      cardBg: '#0F3830',
      border: '#E4CF9A',
      arabicText: '#FFFBF2',
      translationText: '#D1E7DF',
      badgeBg: '#CFAE68',
      badgeText: '#0A2621',
      subText: '#A7C4BC',
    },
    cream: {
      bg: '#F5EFE6',
      cardBg: '#FAF6EE',
      border: '#B89248',
      arabicText: '#2C2518',
      translationText: '#594F3B',
      badgeBg: theme.badgeBg,
      badgeText: '#F2E7D2',
      subText: '#877B66',
    },
  }[cardTheme];

  const handleShareText = async () => {
    if (!surahMeta) return;

    const surahPrefix = language === 'ar' ? 'سورة' : language === 'en' ? 'Surah' : 'Sourate';
    const surahTranslated = language === 'ar' ? (surahMeta?.arabic || '') : language === 'en' ? (surahMeta?.english || '') : (surahMeta?.french || '');
    const watermarkShared = language === 'ar' ? '✦ مشارك عبر والعصر' : language === 'en' ? '✦ Shared from Wal-Asr' : '✦ Partagé depuis Wal-Asr';

    let message = `﷽\n\n`;
    message += `« ${arabicText} »\n\n`;
    if (includeTranslation && effectiveTranslation) {
      message += `"${effectiveTranslation}"\n\n`;
    }
    message += `— ${surahPrefix} ${surahTranslated}${language === 'ar' ? '' : ` (${surahMeta?.romanized || ''})`} [${verseReference}]\n`;
    message += watermarkShared;

    try {
      await Share.share({
        message,
        title: `${surahPrefix} ${language === 'ar' ? (surahMeta?.arabic || '') : (surahMeta?.romanized || '')} (${verseReference}) - Wal-Asr`,
      });
    } catch (err) {
      console.warn('[VerseShareModal] Erreur partage texte:', err);
    }
  };

  const handleShareImage = async () => {
    if (!cardRef.current || isCapturing) return;

    try {
      setIsCapturing(true);

      const uri = await captureRef(cardRef, {
        format: 'png',
        quality: 1.0,
        result: 'tmpfile',
      });

      const surahPrefix = language === 'ar' ? 'سورة' : language === 'en' ? 'Surah' : 'Sourate';
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: `${surahPrefix} ${language === 'ar' ? (surahMeta?.arabic || '') : (surahMeta?.romanized || '')} (${verseReference}) - Wal-Asr`,
          UTI: 'public.png',
        });
      } else {
        await Share.share({
          url: uri,
          message: `${surahPrefix} ${language === 'ar' ? (surahMeta?.arabic || '') : (surahMeta?.romanized || '')} (${verseReference})\n${language === 'ar' ? '✦ مشارك عبر والعصر' : language === 'en' ? '✦ Shared from Wal-Asr' : '✦ Partagé depuis Wal-Asr'}`,
        });
      }
    } catch (error) {
      console.warn('[VerseShareModal] Erreur capture image:', error);
      // Fallback vers le partage texte si la capture échoue
      await handleShareText();
    } finally {
      setIsCapturing(false);
    }
  };

  const handleShare = () => {
    if (shareMode === 'image') {
      handleShareImage();
    } else {
      handleShareText();
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={24}
            glow={true}
            innerBackgroundColor={theme.card}
            contentStyle={styles.outerCard}
          >
            {/* Header */}
            <View style={styles.headerRow}>
              <View style={styles.titleGroup}>
                <Ionicons name="sparkles" size={16} color={theme.gold} />
                <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                  {language === 'ar' ? 'مشاركة الآية' : 'Partager le verset'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={[styles.closeBtn, { backgroundColor: theme.cardAlt }]}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={20} color={theme.textPrimary} />
              </TouchableOpacity>
            </View>

            {/* Mode Selector: Carte Image vs Texte seul */}
            <View style={styles.modeSelectorRow}>
              <TouchableOpacity
                onPress={() => setShareMode('image')}
                activeOpacity={0.8}
                style={[
                  styles.modePill,
                  {
                    backgroundColor: shareMode === 'image' ? theme.badgeBg : theme.cardAlt,
                    borderColor: shareMode === 'image' ? theme.borderGold : 'transparent',
                  },
                ]}
              >
                <Ionicons
                  name="image-outline"
                  size={14}
                  color={shareMode === 'image' ? theme.sectionBadgeIcon : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.modePillText,
                    {
                      color: shareMode === 'image' ? theme.sectionBadgeText : theme.textSecondary,
                      fontWeight: shareMode === 'image' ? '700' : '500',
                    },
                  ]}
                >
                  {language === 'ar' ? 'بطاقة صورة' : 'Carte Image'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setShareMode('text')}
                activeOpacity={0.8}
                style={[
                  styles.modePill,
                  {
                    backgroundColor: shareMode === 'text' ? theme.badgeBg : theme.cardAlt,
                    borderColor: shareMode === 'text' ? theme.borderGold : 'transparent',
                  },
                ]}
              >
                <Ionicons
                  name="document-text-outline"
                  size={14}
                  color={shareMode === 'text' ? theme.sectionBadgeIcon : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.modePillText,
                    {
                      color: shareMode === 'text' ? theme.sectionBadgeText : theme.textSecondary,
                      fontWeight: shareMode === 'text' ? '700' : '500',
                    },
                  ]}
                >
                  {language === 'ar' ? 'نص فقط' : 'Texte seul'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Theme Selector Pills (affiché en mode Image) */}
            {shareMode === 'image' && (
              <View style={styles.themeSelectorRow}>
                {[
                  { key: 'dark', label: language === 'ar' ? 'ليلة ذهبية' : 'Nuit Dorée' },
                  { key: 'emerald', label: language === 'ar' ? 'زمردي' : 'Émeraude' },
                  { key: 'cream', label: language === 'ar' ? 'رق' : 'Parchemin' },
                ].map((t) => {
                  const isSelected = cardTheme === t.key;
                  return (
                    <TouchableOpacity
                      key={t.key}
                      onPress={() => setCardTheme(t.key as CardThemeKey)}
                      activeOpacity={0.8}
                      style={[
                        styles.themePill,
                        {
                          backgroundColor: isSelected
                            ? theme.badgeBg
                            : theme.cardAlt,
                          borderColor: isSelected ? theme.borderGold : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.themePillText,
                          {
                            color: isSelected ? theme.sectionBadgeText : theme.textSecondary,
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {t.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* Preview Scrollable Area */}
            <ScrollView style={styles.cardPreviewScroll} showsVerticalScrollIndicator={false}>
              {shareMode === 'image' ? (
                /* Capture Container pour générer l'image PNG haute fidélité */
                <View ref={cardRef} collapsable={false} style={styles.captureContainer}>
                  <GoldBorderCard
                    borderWidth={1.5}
                    borderRadius={18}
                    angle="diagonal"
                    glow={true}
                    innerBackgroundColor={themeColors.cardBg}
                    style={styles.cardPreviewOuter}
                    contentStyle={styles.cardPreviewInner}
                  >
                    {/* Ornamental Top Seal */}
                    <View style={styles.ornamentTop}>
                      <Text style={[styles.bismillahArabic, { color: themeColors.border }]}>
                        ﷽
                      </Text>
                    </View>

                    {/* Arabic Text */}
                    <Text
                      style={[
                        styles.arabicVerse,
                        { color: themeColors.arabicText },
                      ]}
                    >
                      {arabicText}
                    </Text>

                    {/* French Translation */}
                    {includeTranslation && hasEffectiveTranslation ? (
                      <View style={[styles.translationDivider, { borderTopColor: 'rgba(207, 174, 104, 0.25)' }]}>
                        <Text
                          style={[
                            styles.translationVerse,
                            { color: themeColors.translationText },
                          ]}
                        >
                          « {effectiveTranslation} »
                        </Text>
                      </View>
                    ) : null}

                    {/* Bottom Reference & Wal-Asr watermark */}
                    <View style={styles.cardFooter}>
                      <View
                        style={[
                          styles.surahTag,
                          { backgroundColor: themeColors.badgeBg },
                        ]}
                      >
                        <Text
                          style={[styles.surahTagText, { color: themeColors.badgeText }]}
                          numberOfLines={1}
                        >
                          {language === 'ar' ? 'سورة' : language === 'en' ? 'Surah' : 'Sourate'} {language === 'ar' ? (surahMeta?.arabic || '') : (surahMeta?.romanized || '')} · {verseReference}
                        </Text>
                      </View>

                      <Text
                        style={[styles.watermarkText, { color: themeColors.subText }]}
                        numberOfLines={1}
                      >
                        WAL-ASR · وَالعَصْر
                      </Text>
                    </View>
                  </GoldBorderCard>
                </View>
              ) : (
                /* Aperçu du Texte formaté */
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={18}
                  angle="diagonal"
                  innerBackgroundColor={theme.cardAlt}
                  style={styles.cardPreviewOuter}
                  contentStyle={styles.textPreviewInner}
                >
                  <Text style={[styles.textPreviewBismillah, { color: theme.gold }]}>
                    ﷽
                  </Text>
                  <Text style={[styles.textPreviewArabic, { color: theme.textPrimary }]}>
                    « {arabicText} »
                  </Text>
                  {includeTranslation && hasEffectiveTranslation ? (
                    <Text style={[styles.textPreviewTranslation, { color: theme.textSecondary }]}>
                      "{effectiveTranslation}"
                    </Text>
                  ) : null}
                  <View style={[styles.textPreviewDivider, { borderTopColor: theme.line }]} />
                  <Text style={[styles.textPreviewMeta, { color: theme.gold }]}>
                    — {language === 'ar' ? 'سورة' : language === 'en' ? 'Surah' : 'Sourate'} {language === 'ar' ? (surahMeta?.arabic || '') : language === 'en' ? (surahMeta?.english || '') : (surahMeta?.french || '')} {language === 'ar' ? '' : ` (${surahMeta?.romanized || ''})`} [{verseReference}]
                  </Text>
                  <Text style={[styles.textPreviewWatermark, { color: theme.textMuted }]}>
                    {language === 'ar' ? '✦ مشارك عبر والعصر' : language === 'en' ? '✦ Shared from Wal-Asr' : '✦ Partagé depuis Wal-Asr'}
                  </Text>
                </GoldBorderCard>
              )}
            </ScrollView>

            {/* Option Traduction Toggle */}
            {language !== 'ar' && hasEffectiveTranslation && (
              <TouchableOpacity
                onPress={() => setIncludeTranslation(!includeTranslation)}
                activeOpacity={0.7}
                style={[
                  styles.translationToggleRow,
                  { backgroundColor: theme.cardAlt, borderColor: theme.line },
                ]}
              >
                <Ionicons
                  name={includeTranslation ? 'checkbox' : 'square-outline'}
                  size={17}
                  color={includeTranslation ? theme.gold : theme.textMuted}
                />
                <Text style={[styles.translationToggleText, { color: theme.textPrimary }]}>
                  Inclure la traduction en français
                </Text>
              </TouchableOpacity>
            )}

            {/* Actions CTA */}
            <View style={styles.actionsFooter}>
              <TouchableOpacity
                style={[
                  styles.shareBtn,
                  { backgroundColor: theme.badgeBg },
                ]}
                onPress={handleShare}
                activeOpacity={0.8}
                disabled={isCapturing}
              >
                {isCapturing ? (
                  <>
                    <ActivityIndicator size="small" color={theme.sectionBadgeIcon} />
                    <Text style={[styles.shareBtnText, { color: theme.sectionBadgeText }]}>
                      {language === 'ar' ? 'جارٍ إعداد الصورة...' : "Préparation de l'image..."}
                    </Text>
                  </>
                ) : (
                  <>
                    <Ionicons
                      name={shareMode === 'image' ? 'image-outline' : 'share-social'}
                      size={18}
                      color={theme.sectionBadgeIcon}
                    />
                    <Text style={[styles.shareBtnText, { color: theme.sectionBadgeText }]}>
                      {language === 'ar' ? (shareMode === 'image' ? 'مشاركة الصورة' : 'مشاركة النص') : shareMode === 'image' ? 'Partager l\'image' : 'Partager le texte'}
                    </Text>
                  </>
                )}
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
    padding: 16,
  },
  container: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '92%',
  },
  outerCard: {
    padding: 18,
    borderRadius: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 18,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  modePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  modePillText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_600SemiBold',
  },
  themeSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  themePill: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themePillText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
  },
  cardPreviewScroll: {
    maxHeight: 340,
  },
  captureContainer: {
    backgroundColor: 'transparent',
    padding: 2,
  },
  cardPreviewOuter: {
    marginVertical: 4,
    borderRadius: 18,
  },
  cardPreviewInner: {
    padding: 18,
  },
  ornamentTop: {
    alignItems: 'center',
    marginBottom: 10,
  },
  bismillahArabic: {
    fontFamily: 'KFGQPCHafs',
    fontSize: 20,
    lineHeight: 42,
    writingDirection: 'rtl',
  },
  arabicVerse: {
    fontFamily: 'KFGQPCHafs',
    fontSize: 22,
    lineHeight: 46,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 12,
  },
  translationDivider: {
    borderTopWidth: 1,
    paddingTop: 10,
    marginBottom: 12,
  },
  translationVerse: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13.5,
    lineHeight: 21,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    gap: 8,
  },
  surahTag: {
    flexShrink: 1,
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 10,
  },
  surahTagText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 11,
  },
  watermarkText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 10,
    letterSpacing: 0.8,
    flexShrink: 0,
  },
  textPreviewInner: {
    padding: 16,
    gap: 10,
  },
  textPreviewBismillah: {
    fontFamily: 'KFGQPCHafs',
    fontSize: 18,
    lineHeight: 38,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  textPreviewArabic: {
    fontFamily: 'KFGQPCHafs',
    fontSize: 19,
    lineHeight: 40,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  textPreviewTranslation: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  textPreviewDivider: {
    borderTopWidth: 1,
    marginVertical: 2,
  },
  textPreviewMeta: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
    textAlign: 'center',
  },
  textPreviewWatermark: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 10.5,
    textAlign: 'center',
  },
  translationToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 10,
  },
  translationToggleText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
  },
  actionsFooter: {
    marginTop: 12,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 16,
  },
  shareBtnText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 14.5,
  },
});
