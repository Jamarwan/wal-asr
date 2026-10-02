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
      <TouchableOpacity
        style={[
          styles.surahItem,
          {
            backgroundColor: isSelected
              ? (theme.isDark ? 'rgba(70, 160, 129, 0.16)' : 'rgba(0, 121, 142, 0.10)')
              : theme.card,
            borderColor: isSelected ? theme.borderGold : (theme.isDark ? 'rgba(207, 174, 104, 0.22)' : 'rgba(207, 174, 104, 0.35)'),
          },
          isRTL && { flexDirection: 'row-reverse' },
        ]}
        onPress={() => onSelect(item)}
        activeOpacity={0.7}
      >
        {/* Surah Number Badge */}
        <View
          style={[
            styles.numberBadge,
            {
              backgroundColor: isSelected
                ? theme.gold
                : (theme.isDark ? 'rgba(207, 174, 104, 0.14)' : 'rgba(207, 174, 104, 0.10)'),
              borderColor: theme.borderGold,
              borderWidth: 1,
            },
          ]}
        >
          <Text
            style={[
              styles.numberText,
              { color: isSelected ? '#081c15' : theme.gold },
            ]}
          >
            {isRTL ? toArabicDigits(item.number) : item.number}
          </Text>
        </View>

        {/* Name & Translation */}
        <View style={[styles.surahInfo, isRTL && { alignItems: 'flex-end', marginHorizontal: 8 }]}>
          <View style={[styles.titleRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.surahRomanized, { color: theme.textPrimary }]}>
              {isRTL ? item.arabic : item.romanized}
            </Text>
            <View
              style={[
                styles.typeBadge,
                {
                  backgroundColor:
                    item.type === 'meccan'
                      ? (theme.isDark ? 'rgba(207, 174, 104, 0.18)' : 'rgba(207, 174, 104, 0.14)')
                      : (theme.isDark ? 'rgba(70, 160, 129, 0.16)' : 'rgba(0, 121, 142, 0.12)'),
                  borderColor: theme.borderGold,
                  borderWidth: 1,
                },
              ]}
            >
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
        <View style={[styles.modalContainer, { backgroundColor: theme.card, borderColor: theme.borderGold, borderWidth: 1.5 }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: 'rgba(207, 174, 104, 0.35)' }, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={isRTL ? { alignItems: 'flex-end' } : undefined}>
              <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
                {isRTL ? 'سور القرآن الكريم' : language === 'en' ? 'Surahs of the Holy Quran' : 'Sourates du Saint Coran'}
              </Text>
              <Text style={[styles.headerSub, { color: theme.emerald }]}>
                {isRTL ? '١١٤ سورة · الرسم العثماني' : language === 'en' ? '114 Surahs · Tanzil Uthmani' : '114 Sourates · Tanzil Uthmani'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.card, borderColor: theme.borderGold, borderWidth: 1 }]}
              accessibilityLabel="Fermer"
            >
              <Ionicons name="close" size={20} color={theme.borderGold} />
            </TouchableOpacity>
          </View>

          {/* Search bar */}
          <View style={styles.searchContainer}>
            <View
              style={[
                styles.searchBar,
                {
                  backgroundColor: theme.card,
                  borderColor: searchQuery.length > 0 ? theme.borderGold : (theme.isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(207, 174, 104, 0.40)'),
                  borderWidth: 1,
                },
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
          </View>

          {/* Filter Pills */}
          <View style={[styles.filterRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <TouchableOpacity
              style={[
                styles.filterChip,
                {
                  backgroundColor: filterType === 'all' ? theme.emerald : theme.card,
                  borderColor: filterType === 'all' ? theme.borderGold : (theme.isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(207, 174, 104, 0.40)'),
                  borderWidth: 1,
                },
              ]}
              onPress={() => setFilterType('all')}
            >
              <Text
                style={[
                  styles.filterChipText,
                  { color: filterType === 'all' ? '#FFFFFF' : theme.textPrimary },
                ]}
              >
                {isRTL ? 'الكل (١١٤)' : language === 'en' ? 'All (114)' : 'Toutes (114)'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.filterChip,
                {
                  backgroundColor: filterType === 'meccan' ? theme.emerald : theme.card,
                  borderColor: filterType === 'meccan' ? theme.borderGold : (theme.isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(207, 174, 104, 0.40)'),
                  borderWidth: 1,
                },
              ]}
              onPress={() => setFilterType('meccan')}
            >
              <Text
                style={[
                  styles.filterChipText,
                  { color: filterType === 'meccan' ? '#FFFFFF' : theme.textPrimary },
                ]}
              >
                {isRTL ? 'مكية (٨٦)' : language === 'en' ? 'Meccan (86)' : 'Mecquoises (86)'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.filterChip,
                {
                  backgroundColor: filterType === 'medinan' ? theme.emerald : theme.card,
                  borderColor: filterType === 'medinan' ? theme.borderGold : (theme.isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(207, 174, 104, 0.40)'),
                  borderWidth: 1,
                },
              ]}
              onPress={() => setFilterType('medinan')}
            >
              <Text
                style={[
                  styles.filterChipText,
                  { color: filterType === 'medinan' ? '#FFFFFF' : theme.textPrimary },
                ]}
              >
                {isRTL ? 'مدنية (٢٨)' : language === 'en' ? 'Medinan (28)' : 'Médinoises (28)'}
              </Text>
            </TouchableOpacity>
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
        </View>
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
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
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
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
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
  surahItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  numberBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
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
  typeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
    borderWidth: 1,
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
