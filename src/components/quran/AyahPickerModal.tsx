import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { GoldBorderCard } from '../GoldBorderCard';
import { getSurahMeta } from '../../quran/surahsCatalog';
import { toArabicDigits, SupportedLanguage } from '../../lib/i18n/translations';

interface Props {
  visible: boolean;
  surahNumber: number;
  currentAyahNumber: number;
  onSelectAyah: (ayahNumber: number) => void;
  onClose: () => void;
  language?: SupportedLanguage;
}

export const AyahPickerModal: React.FC<Props> = ({
  visible,
  surahNumber,
  currentAyahNumber,
  onSelectAyah,
  onClose,
  language = 'fr',
}) => {
  const { theme, isDark } = useTheme();
  const [filterQuery, setFilterQuery] = useState('');
  const flatListRef = useRef<FlatList<number>>(null);

  const surahMeta = useMemo(() => getSurahMeta(surahNumber), [surahNumber]);
  const isRTL = language === 'ar';
  const totalAyahs = surahMeta?.ayahCount || 0;

  // Liste des numéros de versets [1, 2, ..., totalAyahs]
  const ayahList = useMemo(() => {
    const list: number[] = [];
    for (let i = 1; i <= totalAyahs; i++) {
      list.push(i);
    }
    const cleanQ = filterQuery.trim();
    if (!cleanQ) return list;
    return list.filter((num) => {
      const western = String(num);
      const arabic = toArabicDigits(num);
      return western.includes(cleanQ) || arabic.includes(cleanQ);
    });
  }, [totalAyahs, filterQuery]);

  // Auto-scroll vers le verset en cours d'écoute à l'ouverture
  useEffect(() => {
    if (visible && currentAyahNumber > 10 && filterQuery === '') {
      const targetIndex = Math.max(
        0,
        Math.min(ayahList.length - 1, Math.floor((currentAyahNumber - 1) / 5) * 5)
      );
      const timer = setTimeout(() => {
        flatListRef.current?.scrollToIndex({ index: targetIndex, animated: false });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [visible, currentAyahNumber, ayahList.length, filterQuery]);

  const handleSelect = (num: number) => {
    onSelectAyah(num);
    onClose();
  };

  const renderAyahItem = ({ item }: { item: number }) => {
    const isSelected = item === currentAyahNumber;
    return (
      <View style={styles.gridItemWrapper}>
        <GoldBorderCard
          borderWidth={isSelected ? 1.5 : 1}
          borderRadius={12}
          glow={isSelected}
          innerGradient={isSelected}
          innerBackgroundColor={
            isSelected
              ? undefined
              : isDark
              ? '#25282F'
              : '#E5DFD5'
          }
          style={styles.gridCard}
          contentStyle={styles.gridCardContent}
        >
          <TouchableOpacity
            style={styles.gridItemBtn}
            onPress={() => handleSelect(item)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={
              isRTL
                ? `الآية ${toArabicDigits(item)}`
                : language === 'en'
                ? `Verse ${item}`
                : `Verset ${item}`
            }
          >
            <Text
              style={[
                styles.gridItemText,
                {
                  color: isSelected
                    ? '#081c15'
                    : isDark
                    ? '#F2E7D2'
                    : theme.textPrimary,
                  fontFamily: isSelected ? 'Outfit_800ExtraBold' : 'Outfit_600SemiBold',
                },
              ]}
            >
              {isRTL ? toArabicDigits(item) : item}
            </Text>
          </TouchableOpacity>
        </GoldBorderCard>
      </View>
    );
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={24}
          angle="diagonal"
          glow={true}
          innerBackgroundColor={theme.card}
          style={styles.modalCard}
          contentStyle={styles.modalContent}
        >
          {/* Header */}
          <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.titleGroup, isRTL && { alignItems: 'flex-end' }]}>
              <View style={[styles.titleWithBadge, isRTL && { flexDirection: 'row-reverse' }]}>
                <GoldBorderCard
                  borderWidth={1.2}
                  borderRadius={8}
                  innerBackgroundColor={theme.badgeBg}
                >
                  <View style={styles.surahNumBadge}>
                    <Text style={styles.surahNumText}>
                      {isRTL ? toArabicDigits(surahNumber) : surahNumber}
                    </Text>
                  </View>
                </GoldBorderCard>
                <Text
                  style={[
                    styles.surahTitleText,
                    { color: isDark ? '#FFF9E6' : theme.textPrimary },
                  ]}
                  numberOfLines={1}
                >
                  {isRTL && surahMeta
                    ? surahMeta.arabic
                    : surahMeta
                    ? surahMeta.romanized
                    : 'Sourate'}
                </Text>
              </View>
              <Text style={[styles.subtitleText, { color: theme.gold }]}>
                {isRTL
                  ? `اختر آية من 1 إلى ${toArabicDigits(totalAyahs)}`
                  : language === 'en'
                  ? `Select verse (1 to ${totalAyahs})`
                  : `Choisir un verset (1 à ${totalAyahs})`}
              </Text>
            </View>

            {/* Bouton Fermer */}
            <GoldBorderCard
              borderWidth={1.2}
              borderRadius={14}
              innerBackgroundColor={theme.badgeBg}
            >
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={onClose}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Fermer"
              >
                <Ionicons name="close" size={16} color="#F2E7D2" />
              </TouchableOpacity>
            </GoldBorderCard>
          </View>

          {/* Recherche rapide si la sourate compte plus de 15 versets */}
          {totalAyahs > 15 && (
            <GoldBorderCard
              borderWidth={1}
              borderRadius={12}
              innerBackgroundColor={isDark ? '#1C1F26' : '#EFEAE1'}
              style={{ marginVertical: 10 }}
            >
              <View style={[styles.searchInputWrapper, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="search" size={15} color={theme.gold} />
                <TextInput
                  style={[
                    styles.searchInput,
                    { color: theme.textPrimary },
                    isRTL && { textAlign: 'right' },
                  ]}
                  value={filterQuery}
                  onChangeText={setFilterQuery}
                  placeholder={
                    isRTL
                      ? 'بحث برقم الآية...'
                      : language === 'en'
                      ? 'Search by verse number...'
                      : 'Rechercher un numéro de verset...'
                  }
                  placeholderTextColor={isDark ? '#8A857B' : '#9E988D'}
                  keyboardType="numeric"
                />
                {Boolean(filterQuery) && (
                  <TouchableOpacity
                    onPress={() => setFilterQuery('')}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Ionicons name="close-circle" size={15} color={theme.textSecondary} />
                  </TouchableOpacity>
                )}
              </View>
            </GoldBorderCard>
          )}

          {/* Grille des versets */}
          <FlatList
            ref={flatListRef}
            data={ayahList}
            keyExtractor={(num) => `ayah_${num}`}
            numColumns={5}
            renderItem={renderAyahItem}
            contentContainerStyle={styles.gridContainer}
            showsVerticalScrollIndicator={true}
            initialNumToRender={40}
            maxToRenderPerBatch={50}
            windowSize={9}
            style={styles.list}
            getItemLayout={(_, index) => ({
              length: 49,
              offset: 49 * Math.floor(index / 5),
              index,
            })}
            onScrollToIndexFailed={(info) => {
              setTimeout(() => {
                flatListRef.current?.scrollToIndex({ index: info.index, animated: false });
              }, 100);
            }}
          />
        </GoldBorderCard>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 390,
    maxHeight: '78%',
    borderRadius: 24,
  },
  modalContent: {
    padding: 16,
    paddingBottom: 6,
    flexShrink: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  titleGroup: {
    flex: 1,
    paddingRight: 8,
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  surahNumBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  surahNumText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    color: '#F2E7D2',
    fontWeight: '700',
  },
  surahTitleText: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    flexShrink: 1,
  },
  subtitleText: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
    marginTop: 2,
  },
  closeBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Outfit_500Medium',
    padding: 0,
  },
  list: {
    marginTop: 4,
  },
  gridContainer: {
    paddingTop: 6,
    paddingBottom: 36,
  },
  gridItemWrapper: {
    flex: 1 / 5,
    padding: 3.5,
  },
  gridCard: {
    alignSelf: 'stretch',
  },
  gridCardContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridItemBtn: {
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridItemText: {
    fontSize: 13,
  },
});
