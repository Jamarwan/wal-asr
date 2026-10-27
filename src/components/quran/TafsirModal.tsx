import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { GoldBorderCard } from '../GoldBorderCard';
import {
  TAFSIR_EDITIONS,
  TafsirEdition,
  getPreferredTafsirEdition,
  setPreferredTafsirEdition,
  loadTafsir,
  TafsirResult,
} from '../../quran/tafsirService';
import { getSurahMeta } from '../../quran/surahsCatalog';

interface TafsirModalProps {
  visible: boolean;
  surahNumber: number;
  ayahNumber: number;
  arabicAyahText?: string;
  onClose: () => void;
  language?: string;
}

export const TafsirModal: React.FC<TafsirModalProps> = ({
  visible,
  surahNumber,
  ayahNumber,
  arabicAyahText,
  onClose,
  language = 'fr',
}) => {
  const { theme, isDark } = useTheme();
  const [selectedEditionId, setSelectedEditionId] = useState<string>(
    language === 'ar'
      ? 'ar-tafsir-muyassar'
      : language === 'en'
      ? 'en-tafisr-ibn-kathir'
      : 'fr-tafsir-al-mukhtasar'
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [tafsirData, setTafsirData] = useState<TafsirResult | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const surahMeta = getSurahMeta(surahNumber);

  // Initialize preference
  useEffect(() => {
    if (visible) {
      getPreferredTafsirEdition(language).then((pref) => {
        setSelectedEditionId(pref);
      });
    }
  }, [visible, language]);

  // Load tafsir on change
  useEffect(() => {
    if (!visible || !surahNumber || !ayahNumber) return;

    let isMounted = true;
    setLoading(true);
    setCopied(false);

    loadTafsir(selectedEditionId, surahNumber, ayahNumber)
      .then((res) => {
        if (isMounted) {
          setTafsirData(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setTafsirData(null);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [visible, surahNumber, ayahNumber, selectedEditionId]);

  const handleSelectEdition = (editionId: string) => {
    setSelectedEditionId(editionId);
    setPreferredTafsirEdition(editionId);
  };

  const handleShare = async () => {
    if (!tafsirData || !surahMeta) return;
    try {
      const shareMessage = `📖 Tafsir - ${surahMeta.french} (${surahMeta.romanized}) [${surahNumber}:${ayahNumber}]\n\n${arabicAyahText ? `${arabicAyahText}\n\n` : ''}Exégèse (${tafsirData.editionName}):\n${tafsirData.text}\n\n— Partagé depuis Wal-Asr`;
      await Share.share({
        message: shareMessage,
      });
    } catch {}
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
            <View style={styles.headerRow}>
              <View style={styles.headerTitleWrap}>
                <View
                  style={[
                    styles.tagBadge,
                    { backgroundColor: theme.badgeBg },
                  ]}
                >
                  <Text style={styles.tagText}>
                    {language === 'ar'
                      ? `${surahMeta?.arabic || `سورة ${surahNumber}`} : الآية ${ayahNumber}`
                      : language === 'en'
                      ? `${surahMeta?.romanized || `Surah ${surahNumber}`} : Verse ${ayahNumber}`
                      : `${surahMeta?.romanized || `Sourate ${surahNumber}`} : Verset ${ayahNumber}`}
                  </Text>
                </View>
                <Text style={[styles.surahArabicTitle, { color: theme.gold }]}>
                  {surahMeta?.arabic}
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

            {/* Arabic Ayah Preview */}
            {arabicAyahText ? (
              <View
                style={[
                  styles.ayahQuoteBox,
                  {
                    backgroundColor: isDark ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.4)',
                    borderColor: 'rgba(207, 174, 104, 0.25)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.arabicQuoteText,
                    { color: theme.textPrimary },
                  ]}
                  numberOfLines={3}
                >
                  {arabicAyahText}
                </Text>
              </View>
            ) : null}

            {/* Tafsir Editions Pill Selector */}
            <View style={styles.editionsScrollWrapper}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.editionsList}
              >
                {TAFSIR_EDITIONS.map((ed) => {
                  const isSelected = ed.id === selectedEditionId;
                  return (
                    <TouchableOpacity
                      key={ed.id}
                      onPress={() => handleSelectEdition(ed.id)}
                      activeOpacity={0.75}
                      style={[
                        styles.editionPill,
                        {
                          backgroundColor: isSelected
                            ? theme.badgeBg
                            : isDark
                            ? '#25282F'
                            : '#E3DDD3',
                          borderColor: isSelected
                            ? '#CFAE68'
                            : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.editionPillText,
                          {
                            color: isSelected
                              ? '#F2E7D2'
                              : theme.textSecondary,
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {ed.arabicName}
                      </Text>
                      <Text
                        style={[
                          styles.editionPillSub,
                          {
                            color: isSelected
                              ? 'rgba(242, 231, 210, 0.8)'
                              : theme.textSecondary,
                          },
                        ]}
                      >
                        {ed.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Content Body */}
            <ScrollView
              style={styles.contentScroll}
              contentContainerStyle={styles.contentContainer}
              showsVerticalScrollIndicator={true}
            >
              {loading ? (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator size="large" color={theme.gold} />
                  <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
                    Chargement de l'exégèse (Tafsir)...
                  </Text>
                </View>
              ) : tafsirData && tafsirData.text ? (
                <View style={styles.tafsirBody}>
                  <Text
                    style={[
                      styles.tafsirText,
                      {
                        color: theme.textPrimary,
                        textAlign: tafsirData.rtl ? 'right' : 'left',
                        writingDirection: tafsirData.rtl ? 'rtl' : 'ltr',
                        lineHeight: tafsirData.rtl ? 32 : 24,
                        fontSize: tafsirData.rtl ? 18 : 15,
                        fontFamily: tafsirData.rtl ? 'Amiri_Regular' : 'Outfit_400Regular',
                      },
                    ]}
                  >
                    {tafsirData.text}
                  </Text>
                </View>
              ) : (
                <View style={styles.errorWrap}>
                  <Ionicons name="alert-circle-outline" size={32} color={theme.textSecondary} />
                  <Text style={[styles.errorText, { color: theme.textSecondary }]}>
                    Ce commentaire n'a pas pu être chargé pour le moment. Veuillez vérifier votre connexion internet.
                  </Text>
                </View>
              )}
            </ScrollView>

            {/* Footer Actions */}
            <View style={styles.footerRow}>
              <TouchableOpacity
                style={[
                  styles.actionButton,
                  {
                    backgroundColor: theme.badgeBg,
                  },
                ]}
                onPress={handleShare}
                activeOpacity={0.8}
              >
                <Ionicons name="share-social-outline" size={18} color="#F2E7D2" />
                <Text style={styles.actionBtnText}>Partager l'exégèse</Text>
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
    backgroundColor: 'rgba(0, 0, 0, 0.70)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    maxHeight: '85%',
    width: '100%',
    paddingHorizontal: 10,
    paddingBottom: 20,
  },
  modalCard: {
    padding: 16,
    maxHeight: '100%',
    borderRadius: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tagBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: {
    color: '#F2E7D2',
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
  },
  surahArabicTitle: {
    fontFamily: 'KFGQPCHafs',
    fontSize: 20,
    lineHeight: 40,
    writingDirection: 'rtl',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayahQuoteBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  arabicQuoteText: {
    fontFamily: 'KFGQPCHafs',
    fontSize: 18,
    lineHeight: 38,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  editionsScrollWrapper: {
    marginBottom: 12,
  },
  editionsList: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  editionPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editionPillText: {
    fontSize: 13,
  },
  editionPillSub: {
    fontSize: 10,
    marginTop: 2,
  },
  contentScroll: {
    maxHeight: 340,
    minHeight: 180,
  },
  contentContainer: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  loadingWrap: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
  },
  tafsirBody: {
    paddingBottom: 16,
  },
  tafsirText: {
    letterSpacing: 0.2,
  },
  errorWrap: {
    paddingVertical: 30,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  errorText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    textAlign: 'center',
  },
  footerRow: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(207, 174, 104, 0.2)',
    paddingTop: 12,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
  },
  actionBtnText: {
    color: '#F2E7D2',
    fontFamily: 'Outfit_700Bold',
    fontSize: 13,
  },
});
