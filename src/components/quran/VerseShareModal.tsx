import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { GoldBorderCard } from '../GoldBorderCard';
import { getSurahMeta } from '../../quran/surahsCatalog';

interface VerseShareModalProps {
  visible: boolean;
  surahNumber: number;
  ayahNumber: number;
  arabicText: string;
  translationFr?: string;
  translationEn?: string;
  onClose: () => void;
}

type CardThemeKey = 'dark' | 'emerald' | 'cream';

export const VerseShareModal: React.FC<VerseShareModalProps> = ({
  visible,
  surahNumber,
  ayahNumber,
  arabicText,
  translationFr,
  translationEn,
  onClose,
}) => {
  const { theme, isDark } = useTheme();
  const [cardTheme, setCardTheme] = useState<CardThemeKey>('dark');
  const [includeTranslation, setIncludeTranslation] = useState<boolean>(true);

  const surahMeta = getSurahMeta(surahNumber);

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
      badgeBg: '#00798e',
      badgeText: '#F2E7D2',
      subText: '#877B66',
    },
  }[cardTheme];

  const handleShareText = async () => {
    if (!surahMeta) return;

    let message = `﷽\n\n`;
    message += `« ${arabicText} »\n\n`;
    if (includeTranslation && translationFr) {
      message += `"${translationFr}"\n\n`;
    }
    message += `— Sourate ${surahMeta.french} (${surahMeta.romanized}) [${surahNumber}:${ayahNumber}]\n`;
    message += `✦ Partagé depuis Wal-Asr`;

    try {
      await Share.share({
        message,
        title: `Verset - ${surahMeta.romanized} (${surahNumber}:${ayahNumber})`,
      });
    } catch {}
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
            innerBackgroundColor={isDark ? '#1C1E22' : '#F3EFEA'}
            contentStyle={styles.outerCard}
          >
            {/* Header */}
            <View style={styles.headerRow}>
              <View style={styles.titleGroup}>
                <Ionicons name="sparkles" size={16} color={theme.gold} />
                <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                  Partager le verset
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={[styles.closeBtn, { backgroundColor: isDark ? '#2A2D33' : '#E5DFD5' }]}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={20} color={theme.textPrimary} />
              </TouchableOpacity>
            </View>

            {/* Theme Selector Pills */}
            <View style={styles.themeSelectorRow}>
              {[
                { key: 'dark', label: 'Nuit Dorée' },
                { key: 'emerald', label: 'Émeraude' },
                { key: 'cream', label: 'Parchemin' },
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
                          ? isDark
                            ? '#0f4d44'
                            : '#00798e'
                          : isDark
                          ? '#25282F'
                          : '#E3DDD3',
                        borderColor: isSelected ? '#CFAE68' : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.themePillText,
                        {
                          color: isSelected ? '#F2E7D2' : theme.textSecondary,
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

            {/* Card Preview avec le contour or métallique authentique Wal-Asr */}
            <ScrollView style={styles.cardPreviewScroll} showsVerticalScrollIndicator={false}>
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
                    {
                      color: themeColors.arabicText,
                    },
                  ]}
                >
                  {arabicText}
                </Text>

                {/* French Translation */}
                {includeTranslation && translationFr ? (
                  <View style={[styles.translationDivider, { borderTopColor: 'rgba(207, 174, 104, 0.25)' }]}>
                    <Text
                      style={[
                        styles.translationVerse,
                        {
                          color: themeColors.translationText,
                        },
                      ]}
                    >
                      « {translationFr} »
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
                      Sourate {surahMeta?.romanized || ''} · {surahNumber}:{ayahNumber}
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
            </ScrollView>

            {/* Actions */}
            <View style={styles.actionsFooter}>
              <TouchableOpacity
                style={[
                  styles.shareBtn,
                  { backgroundColor: isDark ? '#0f4d44' : '#00798e' },
                ]}
                onPress={handleShareText}
                activeOpacity={0.8}
              >
                <Ionicons name="share-social" size={18} color="#F2E7D2" />
                <Text style={styles.shareBtnText}>Partager maintenant</Text>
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
    maxHeight: '90%',
  },
  outerCard: {
    padding: 18,
    borderRadius: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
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
  themeSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  themePill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themePillText: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
  },
  cardPreviewScroll: {
    maxHeight: 380,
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
    marginBottom: 12,
  },
  bismillahArabic: {
    fontFamily: 'Amiri_Bold',
    fontSize: 20,
  },
  arabicVerse: {
    fontFamily: 'Amiri_Bold',
    fontSize: 22,
    lineHeight: 38,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 14,
  },
  translationDivider: {
    borderTopWidth: 1,
    paddingTop: 12,
    marginBottom: 14,
  },
  translationVerse: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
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
  actionsFooter: {
    marginTop: 14,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 16,
  },
  shareBtnText: {
    color: '#F2E7D2',
    fontFamily: 'Outfit_700Bold',
    fontSize: 15,
  },
});
