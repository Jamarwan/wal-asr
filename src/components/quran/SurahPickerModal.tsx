import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { GoldBorderCard } from '../GoldBorderCard';
import { SURAHS_CATALOG } from '../../quran/surahsCatalog';
import { SurahMeta } from '../../quran/types';
import { searchSurahs } from '../../quran/quranService';
import { toArabicDigits, SupportedLanguage } from '../../lib/i18n/translations';

interface Props {
  visible: boolean;
  selectedSurahNumber: number;
  onSelectSurah: (surah: SurahMeta) => void;
  onClose: () => void;
  language?: SupportedLanguage;
}

interface SurahItemRowProps {
  item: SurahMeta;
  isSelected: boolean;
  theme: any;
  onSelect: (surah: SurahMeta) => void;
  language?: SupportedLanguage;
}

const SurahItemRow = React.memo<SurahItemRowProps>(
  ({ item, isSelected, theme, onSelect, language = 'fr' }) => {
    const isRTL = language === 'ar';
    return (
      <GoldBorderCard
        borderWidth={isSelected ? 1.5 : 1}
        borderRadius={14}
        glow={isSelected}
        innerBackgroundColor={
          isSelected
            ? (theme.isDark ? '#13382C' : '#D9F0EA')
            : theme.card
        }
        style={{ marginBottom: 8 }}
      >
        <TouchableOpacity
          style={[styles.surahItemInner, isRTL && { flexDirection: 'row-reverse' }]}
          onPress={() => onSelect(item)}
          activeOpacity={0.7}
        >
        {/* Surah Number Badge */}
        <GoldBorderCard
          borderWidth={1}
          borderRadius={12}
          innerBackgroundColor={
            isSelected
              ? theme.gold
              : (theme.isDark ? '#2b2416' : '#fef7e6')
          }
        >
          <View style={styles.numberBadgeInner}>
            <Text
              style={[
                styles.numberText,
                { color: isSelected ? '#081c15' : (theme.isDark ? '#f8e8ac' : '#835e24') },
              ]}
            >
              {isRTL ? toArabicDigits(item.number) : item.number}
            </Text>
          </View>
        </GoldBorderCard>

        {/* Name & Translation */}
        <View style={[styles.surahInfo, isRTL && { alignItems: 'flex-end', marginHorizontal: 8 }]}>
          <View style={[styles.titleRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.surahRomanized, { color: theme.textPrimary }]}>
              {isRTL ? item.arabic : item.romanized}
            </Text>
            <GoldBorderCard
              borderWidth={1}
              borderRadius={6}
              innerBackgroundColor={
                item.type === 'meccan'
                  ? (theme.isDark ? '#2b2416' : '#fdf8ee')
                  : (theme.isDark ? '#14382c' : '#e0f2ee')
              }
            >
              <View style={styles.typeBadgeInner}>
                <Text
                  style={[
                    styles.typeBadgeText,
                    {
                      color:
                        item.type === 'meccan' ? (theme.isDark ? theme.goldLight : '#835E24') : (theme.isDark ? '#6EE7B7' : '#00798e'),
                    },
                  ]}
                >
                  {isRTL
                    ? item.type === 'meccan' ? 'مكية' : 'مدنية'
                    : language === 'en'
                    ? item.type === 'meccan' ? 'Meccan' : 'Medinan'
                    : item.type === 'meccan' ? 'Mecquoise' : 'Médinoise'}
                </Text>
              </View>
            </GoldBorderCard>
          </View>

          {!isRTL && (
            <Text style={[styles.frenchName, { color: theme.textSecondary }]}>
              {language === 'en' ? item.english : item.french}
            </Text>
          )}

          <Text style={[styles.metaRow, { color: theme.textSecondary }]}>
            {isRTL
              ? `${toArabicDigits(item.ayahCount)} آيات · الجزء ${toArabicDigits(item.juz)}`
              : language === 'en'
              ? `${item.ayahCount} verses · Juz ${item.juz}`
              : `${item.ayahCount} versets · Juz ${item.juz}`}
          </Text>
        </View>

        {/* Arabic Calligraphy Name */}
        {!isRTL && (
          <Text style={[styles.arabicTitle, { color: theme.textPrimary }]}>
            {item.arabic}
          </Text>
        )}
        </TouchableOpacity>
      </GoldBorderCard>
    );
  },
  (prev, next) =>
    prev.item.number === next.item.number &&
    prev.isSelected === next.isSelected &&
    prev.theme.bg === next.theme.bg
);

export const SurahPickerModal: React.FC<Props> = ({
  visible,
  selectedSurahNumber,
  onSelectSurah,
  onClose,
  language = 'fr',
}) => {
  if (!visible) return null;

  const { theme } = useTheme();
  const isRTL = language === 'ar';
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'meccan' | 'medinan'>('all');

  const filteredSurahs = useMemo(() => {
    let list = searchSurahs(searchQuery);
    if (filterType !== 'all') {
      list = list.filter((s) => s.type === filterType);
    }
    return list;
  }, [searchQuery, filterType]);

  const handleSelect = useCallback(
    (surah: SurahMeta) => {
      onSelectSurah(surah);
      onClose();
    },
    [onSelectSurah, onClose]
  );

  const renderSurahItem = useCallback(
    ({ item }: { item: SurahMeta }) => (
      <SurahItemRow
        item={item}
        isSelected={item.number === selectedSurahNumber}
        theme={theme}
        onSelect={handleSelect}
        language={language}
      />
    ),
    [selectedSurahNumber, theme, handleSelect, language]
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={26}
          innerBackgroundColor={theme.card}
          style={{ height: '88%', width: '100%' }}
          contentStyle={{ height: '100%' }}
        >
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.borderGold, borderBottomWidth: 1.5 }, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={isRTL ? { alignItems: 'flex-end' } : undefined}>
              <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
                {isRTL ? 'سور القرآن الكريم' : language === 'en' ? 'Surahs of the Holy Quran' : 'Sourates du Saint Coran'}
              </Text>
              <Text style={[styles.headerSub, { color: theme.emerald }]}>
                {isRTL ? '١١٤ سورة · الرسم العثماني' : language === 'en' ? '114 Surahs · Tanzil Uthmani' : '114 Sourates · Tanzil Uthmani'}
              </Text>
            </View>
            <GoldBorderCard
              borderWidth={1}
              borderRadius={18}
              innerBackgroundColor={theme.card}
            >
              <TouchableOpacity
                onPress={onClose}
                style={styles.closeBtnInner}
                accessibilityLabel="Fermer"
              >
                <Ionicons name="close" size={20} color={theme.borderGold} />
              </TouchableOpacity>
            </GoldBorderCard>
          </View>

          {/* Search bar */}
          <View style={styles.searchContainer}>
            <GoldBorderCard
              borderWidth={1.5}
              borderRadius={14}
              innerBackgroundColor={theme.card}
              style={{ width: '100%' }}
            >
              <View
                style={[
                  styles.searchBarInner,
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
              >
                <Ionicons name="search" size={18} color={theme.gold} />
                <TextInput
                  style={[styles.searchInput, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}
                  placeholder={isRTL ? 'ابحث عن سورة بالاسم أو الرقم...' : language === 'en' ? 'Search by name, number...' : 'Rechercher par nom, numéro (ex: 1, Fatiha)...'}
                  placeholderTextColor={theme.textSecondary}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  clearButtonMode="while-editing"
                  autoCorrect={false}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={18} color={theme.textSecondary} />
                  </TouchableOpacity>
                )}
              </View>
            </GoldBorderCard>
          </View>

          {/* Filter Pills */}
          <View style={[styles.filterRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <GoldBorderCard
              borderWidth={filterType === 'all' ? 1.5 : 1}
              borderRadius={16}
              glow={filterType === 'all'}
              innerBackgroundColor={filterType === 'all' ? (theme.isDark ? '#13382C' : '#D9F0EA') : theme.card}
            >
              <TouchableOpacity
                style={styles.filterChipInner}
                onPress={() => setFilterType('all')}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: filterType === 'all' ? (theme.isDark ? '#6EE7B7' : '#00798E') : theme.textPrimary },
                    filterType === 'all' && { fontWeight: '800' },
                  ]}
                >
                  {isRTL ? 'الكل (١١٤)' : language === 'en' ? 'All (114)' : 'Toutes (114)'}
                </Text>
              </TouchableOpacity>
            </GoldBorderCard>

            <GoldBorderCard
              borderWidth={filterType === 'meccan' ? 1.5 : 1}
              borderRadius={16}
              glow={filterType === 'meccan'}
              innerBackgroundColor={filterType === 'meccan' ? (theme.isDark ? '#13382C' : '#D9F0EA') : theme.card}
            >
              <TouchableOpacity
                style={styles.filterChipInner}
                onPress={() => setFilterType('meccan')}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: filterType === 'meccan' ? (theme.isDark ? '#6EE7B7' : '#00798E') : theme.textPrimary },
                    filterType === 'meccan' && { fontWeight: '800' },
                  ]}
                >
                  {isRTL ? 'مكية (٨٦)' : language === 'en' ? 'Meccan (86)' : 'Mecquoises (86)'}
                </Text>
              </TouchableOpacity>
            </GoldBorderCard>

            <GoldBorderCard
              borderWidth={filterType === 'medinan' ? 1.5 : 1}
              borderRadius={16}
              glow={filterType === 'medinan'}
              innerBackgroundColor={filterType === 'medinan' ? (theme.isDark ? '#13382C' : '#D9F0EA') : theme.card}
            >
              <TouchableOpacity
                style={styles.filterChipInner}
                onPress={() => setFilterType('medinan')}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: filterType === 'medinan' ? (theme.isDark ? '#6EE7B7' : '#00798E') : theme.textPrimary },
                    filterType === 'medinan' && { fontWeight: '800' },
                  ]}
                >
                  {isRTL ? 'مدنية (٢٨)' : language === 'en' ? 'Medinan (28)' : 'Médinoises (28)'}
                </Text>
              </TouchableOpacity>
            </GoldBorderCard>
          </View>

          {/* Surah List */}
          <FlatList
            data={filteredSurahs}
            keyExtractor={(item) => String(item.number)}
            contentContainerStyle={styles.listContent}
            removeClippedSubviews={Platform.OS === 'android'}
            initialNumToRender={12}
            maxToRenderPerBatch={12}
            updateCellsBatchingPeriod={50}
            windowSize={5}
            renderItem={renderSurahItem}
          />
        </GoldBorderCard>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    height: '88%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtnInner: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  searchBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    padding: 0,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  filterChipInner: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 30,
    paddingTop: 6,
    gap: 8,
  },
  surahItemInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  numberBadgeInner: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  surahInfo: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  surahRomanized: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  typeBadgeInner: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBadgeText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  frenchName: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12.5,
    marginTop: 2,
  },
  metaRow: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  arabicTitle: {
    fontSize: 22,
    fontFamily: 'Outfit_700Bold',
    fontWeight: 'bold',
    textAlign: 'right',
    paddingRight: 4,
  },
});
