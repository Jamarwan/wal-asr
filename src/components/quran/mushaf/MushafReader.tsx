/**
 * MushafReader.tsx
 *
 * Lecteur plein écran pour le Mode 1 (Mushaf Madinah authentique 604 pages).
 * Offre un défilement horizontal fluide de page en page, un saut direct de page,
 * et une synchronisation automatique bidirectionnelle avec la récitation audio.
 */

import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../theme/ThemeContext';
import { MUSHAF_TOTAL_PAGES } from '../../../quran/mushafLayoutService';
import { findPageForAyah, getPageMeta, formatArabicPageNumber } from '../../../quran/mushafPagesCatalog';
import { getSurahByNumber } from '../../../quran/surahsCatalog';
import { SupportedLanguage, toArabicDigits } from '../../../lib/i18n/translations';
import { MushafPageView } from './MushafPageView';
import { GoldBorderCard } from '../../GoldBorderCard';

export interface MushafReaderRef {
  prevPage: () => void;
  nextPage: () => void;
  jumpToPage: (page: number) => void;
  openJumpModal: () => void;
}

export interface MushafReaderProps {
  initialPage?: number;
  activeSurah?: number;
  activeAyah?: number;
  activeWordIndex?: number | null;
  hideQuickBar?: boolean;
  onPlayAyah?: (surah: number, ayah: number) => void;
  onSeekToWord?: (wordPosition: number) => void;
  onPageChange?: (page: number) => void;
  language?: SupportedLanguage;
}

const ALL_PAGES = Array.from({ length: MUSHAF_TOTAL_PAGES }, (_, i) => i + 1);

export const MushafReader = React.forwardRef<MushafReaderRef, MushafReaderProps>(
  (
    {
      initialPage = 1,
      activeSurah,
      activeAyah,
      activeWordIndex,
      hideQuickBar = false,
      onPlayAyah,
      onSeekToWord,
      onPageChange,
      language = 'fr',
    },
    ref
  ) => {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';
  const screenWidth = Dimensions.get('window').width;
  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const [isJumpModalVisible, setIsJumpModalVisible] = useState(false);
  const flatListRef = useRef<FlatList<number>>(null);
  const isUserScrolling = useRef(false);

  // Synchronisation automatique de la page avec la propriété initialPage
  useEffect(() => {
    if (initialPage && initialPage !== currentPage && !isUserScrolling.current) {
      setCurrentPage(initialPage);
      flatListRef.current?.scrollToIndex({
        index: Math.max(0, Math.min(MUSHAF_TOTAL_PAGES - 1, initialPage - 1)),
        animated: false,
      });
    }
  }, [initialPage]);

  // Synchronisation automatique de la page avec le verset en cours de lecture
  useEffect(() => {
    if (activeSurah != null && activeAyah != null && !isUserScrolling.current) {
      const pageForAyah = findPageForAyah(activeSurah, activeAyah);
      if (pageForAyah && pageForAyah !== currentPage) {
        setCurrentPage(pageForAyah);
        flatListRef.current?.scrollToIndex({
          index: pageForAyah - 1,
          animated: true,
        });
      }
    }
  }, [activeSurah, activeAyah]);

  const handleMomentumScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const newPage = Math.round(offsetX / screenWidth) + 1;
      const clampedPage = Math.max(1, Math.min(MUSHAF_TOTAL_PAGES, newPage));
      if (clampedPage !== currentPage) {
        setCurrentPage(clampedPage);
        onPageChange?.(clampedPage);
      }
      isUserScrolling.current = false;
    },
    [screenWidth, currentPage, onPageChange]
  );

  const jumpToPage = useCallback(
    (page: number) => {
      const clamped = Math.max(1, Math.min(MUSHAF_TOTAL_PAGES, page));
      setCurrentPage(clamped);
      onPageChange?.(clamped);
      setIsJumpModalVisible(false);
      flatListRef.current?.scrollToIndex({
        index: clamped - 1,
        animated: false,
      });
    },
    [onPageChange]
  );

  // Méthodes impératives exposées au parent (QuranModal)
  useImperativeHandle(
    ref,
    () => ({
      prevPage: () => jumpToPage(currentPage - 1),
      nextPage: () => jumpToPage(currentPage + 1),
      jumpToPage,
      openJumpModal: () => setIsJumpModalVisible(true),
    }),
    [currentPage, jumpToPage]
  );

  const [pageHeight, setPageHeight] = useState<number>(0);

  const handleWordPress = useCallback(
    (surah: number, ayah: number, wordPosition: number) => {
      if (onPlayAyah) {
        onPlayAyah(surah, ayah);
      }
      if (onSeekToWord) {
        onSeekToWord(wordPosition);
      }
    },
    [onPlayAyah, onSeekToWord]
  );

  const keyExtractor = useCallback((page: number) => `mushaf-p-${page}`, []);

  const getItemLayout = useCallback(
    (_: any, index: number) => ({
      length: screenWidth,
      offset: screenWidth * index,
      index,
    }),
    [screenWidth]
  );

  const currentPageMeta = getPageMeta(currentPage);
  const primarySurah = currentPageMeta?.surahNumbers[0]
    ? getSurahByNumber(currentPageMeta.surahNumbers[0])
    : null;

  const renderItem = useCallback(
    ({ item }: { item: number }) => {
      return (
        <View
          style={{
            width: screenWidth,
            height: pageHeight > 0 ? pageHeight : undefined,
            justifyContent: 'center',
          }}
        >
          <MushafPageView
            pageNumber={item}
            containerWidth={screenWidth}
            containerHeight={pageHeight}
            activeSurah={activeSurah}
            activeAyah={activeAyah}
            activeWordIndex={activeWordIndex}
            onWordPress={handleWordPress}
            onAyahPress={onPlayAyah}
          />
        </View>
      );
    },
    [screenWidth, pageHeight, activeSurah, activeAyah, activeWordIndex, handleWordPress, onPlayAyah]
  );

  return (
    <View
      style={styles.container}
      onLayout={(e) => {
        const h = e.nativeEvent.layout.height;
        const targetHeight = hideQuickBar ? h : h - 44;
        if (h > 0 && Math.abs(targetHeight - pageHeight) > 4) {
          setPageHeight(targetHeight);
        }
      }}
    >
      {/* Barre de navigation rapide en haut du Mushaf (affichée uniquement si non masquée) */}
      {!hideQuickBar && (
        <View style={styles.quickBar}>
          <TouchableOpacity
            style={styles.quickBarButton}
            onPress={() => jumpToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isRTL ? 'chevron-forward' : 'chevron-back'}
              size={18}
              color={currentPage <= 1 ? (isDark ? 'rgba(242,231,210,0.25)' : 'rgba(26,24,20,0.25)') : theme.gold}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.pageJumpBadge}
            onPress={() => setIsJumpModalVisible(true)}
            activeOpacity={0.8}
          >
            <GoldBorderCard
              borderWidth={1.5}
              borderRadius={12}
              innerBackgroundColor={theme.badgeBg}
              glow={true}
              contentStyle={styles.badgeContent}
            >
              <Text style={[styles.badgeText, { color: '#F2E7D2' }]}>
                {primarySurah ? `سورة ${primarySurah.arabic}` : isRTL ? `صفحة ${toArabicDigits(currentPage)}` : language === 'en' ? `Page ${currentPage}` : `Page ${currentPage}`}
              </Text>
              <Text style={[styles.badgeSubText, { color: '#F2E7D2' }, isRTL && { writingDirection: 'ltr' }]}>
                {isRTL
                  ? `صفحة ${toArabicDigits(currentPage)} / ${toArabicDigits(MUSHAF_TOTAL_PAGES)} ▾`
                  : language === 'en'
                  ? `Page ${currentPage} / ${MUSHAF_TOTAL_PAGES} ▾`
                  : `Page ${currentPage} / ${MUSHAF_TOTAL_PAGES} ▾`}
              </Text>
            </GoldBorderCard>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickBarButton}
            onPress={() => jumpToPage(currentPage + 1)}
            disabled={currentPage >= MUSHAF_TOTAL_PAGES}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isRTL ? 'chevron-back' : 'chevron-forward'}
              size={18}
              color={currentPage >= MUSHAF_TOTAL_PAGES ? (isDark ? 'rgba(242,231,210,0.25)' : 'rgba(26,24,20,0.25)') : theme.gold}
            />
          </TouchableOpacity>
        </View>
      )}

      {/* Carrousel 604 pages avec pagination horizontale */}
      <FlatList
        ref={flatListRef}
        data={ALL_PAGES}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={Math.max(0, initialPage - 1)}
        getItemLayout={getItemLayout}
        onScrollBeginDrag={() => {
          isUserScrolling.current = true;
        }}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        windowSize={3}
        maxToRenderPerBatch={2}
        initialNumToRender={1}
        removeClippedSubviews={true}
      />

      {/* Modal de saut rapide vers une page ou une sourate */}
      <Modal
        visible={isJumpModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsJumpModalVisible(false)}
      >
        <TouchableOpacity
          style={[styles.modalBackdrop, { backgroundColor: theme.modalOverlay }]}
          activeOpacity={1}
          onPress={() => setIsJumpModalVisible(false)}
        >
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={20}
            glow={true}
            innerBackgroundColor={theme.card}
            style={{ width: '100%', maxWidth: 360 }}
            contentStyle={{ padding: 20, alignItems: 'center' }}
          >
            <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
              {isRTL ? 'الانتقال إلى صفحة في المصحف' : language === 'en' ? 'Go to a Mushaf page' : 'Aller à une page du Mushaf'}
            </Text>

            <View style={styles.modalQuickGrid}>
              {[1, 50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 604].map((p) => {
                const isSelected = currentPage === p;
                return (
                  <TouchableOpacity
                    key={p}
                    style={[
                      styles.quickJumpBtn,
                      {
                        backgroundColor: isSelected ? theme.badgeBg : theme.cardAlt,
                        borderColor: isSelected ? theme.borderGold : theme.cardBorder,
                      },
                    ]}
                    onPress={() => jumpToPage(p)}
                  >
                    <Text
                      style={[
                        styles.quickJumpText,
                        { color: isSelected ? '#F2E7D2' : theme.textPrimary },
                      ]}
                    >
                      {isRTL ? `صفحة ${toArabicDigits(p)}` : language === 'en' ? `p. ${p}` : `p. ${p}`}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setIsJumpModalVisible(false)}
            >
              <Text style={[styles.modalCloseText, { color: theme.textPrimary }]}>
                {isRTL ? 'إغلاق' : language === 'en' ? 'Close' : 'Fermer'}
              </Text>
            </TouchableOpacity>
          </GoldBorderCard>
        </TouchableOpacity>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  quickBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 2,
    height: 38,
  },
  quickBarButton: {
    padding: 6,
    borderRadius: 8,
  },
  pageJumpBadge: {
    alignItems: 'center',
  },
  badgeContent: {
    paddingHorizontal: 12,
    paddingVertical: 2,
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  badgeSubText: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    marginTop: 0,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalTitle: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    marginBottom: 16,
  },
  modalQuickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
  },
  quickJumpBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickJumpText: {
    fontSize: 13,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  modalCloseBtn: {
    paddingVertical: 8,
    paddingHorizontal: 20,
  },
  modalCloseText: {
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontSize: 15,
  },
});
