/**
 * MushafPageView.tsx
 *
 * Rendu vectoriel officiel 15 lignes du Mushaf de Médine (Complexe Roi Fahd de Médine).
 * Supporte la synchronisation audio mot à mot (mise en surbrillance en temps réel)
 * et le saut direct au mot touché (tap-to-seek).
 *
 * Calibre la taille de police et la hauteur de ligne pour s'adapter rigoureusement
 * à la hauteur disponible de l'écran sans aucune troncature ni coupure en bas de page.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import {
  MUSHAF_LINE_BOX_SLACK_EM,
  MUSHAF_LINE_HEIGHT_EM,
  MushafLine,
  MushafWord,
  ensurePageFont,
  gapMetrics,
  getPageFontFamily,
  getPageLayout,
  isFramedPage,
  isPageFontLoaded,
  lineGapCount,
  lineSpaceEm,
  lineTokenStream,
  pageBlockEm,
  pageMeasureEm,
  warmAround,
} from '../../../quran/mushafLayoutService';
import { getPageMeta, formatArabicPageNumber } from '../../../quran/mushafPagesCatalog';
import { getSurahByNumber } from '../../../quran/surahsCatalog';
import { BasmalahRow, OrnamentColors, SurahBandRow } from './MushafOrnaments';
import { GoldBorderCard, WALASR_GOLD_PALETTE } from '../../GoldBorderCard';

interface MushafPageViewProps {
  pageNumber: number;
  containerWidth: number;
  containerHeight?: number;
  activeSurah?: number;
  activeAyah?: number;
  activeWordIndex?: number | null;
  onWordPress?: (surah: number, ayah: number, wordPosition: number) => void;
  onAyahPress?: (surah: number, ayah: number) => void;
}

export const MushafPageView = React.memo<MushafPageViewProps>(
  ({
    pageNumber,
    containerWidth,
    containerHeight,
    activeSurah,
    activeAyah,
    activeWordIndex,
    onWordPress,
    onAyahPress,
  }) => {
    const { theme, isDark } = useTheme();
    const [fontFamily, setFontFamily] = useState<string | null>(() =>
      isPageFontLoaded(pageNumber) ? getPageFontFamily(pageNumber) : null
    );

    useEffect(() => {
      let isMounted = true;
      warmAround(pageNumber, 2);

      if (isPageFontLoaded(pageNumber)) {
        setFontFamily(getPageFontFamily(pageNumber));
      } else {
        ensurePageFont(pageNumber).then((family) => {
          if (isMounted && family) {
            setFontFamily(family);
          }
        });
      }

      return () => {
        isMounted = false;
      };
    }, [pageNumber]);

    const layout = useMemo(() => getPageLayout(pageNumber), [pageNumber]);
    const pageMeta = useMemo(() => getPageMeta(pageNumber), [pageNumber]);

    const primarySurah = useMemo(() => {
      if (!pageMeta || pageMeta.surahNumbers.length === 0) return null;
      return getSurahByNumber(pageMeta.surahNumbers[0]);
    }, [pageMeta]);

    if (!layout) {
      return (
        <View style={[styles.centerContainer, { width: containerWidth }]}>
          <ActivityIndicator size="small" color={theme.gold} />
        </View>
      );
    }

    // 1. Largeur utile pour le bloc de texte
    const textWidth = Math.max(100, containerWidth - 20);
    const innerContentWidth = textWidth - 8;
    const measureEm = pageMeasureEm(layout);
    const blockEm = pageBlockEm(layout);
    const fontSizeFromWidth = blockEm > 0 ? innerContentWidth / blockEm : 20;

    // 2. Hauteur utile : adaptation exacte pour que les 15 lignes rentrent à 100% dans l'écran
    const screenH = Dimensions.get('window').height;
    const effectiveContainerHeight = containerHeight && containerHeight > 250
      ? containerHeight
      : screenH * 0.70;

    const headerReserve = 28;
    const footerReserve = 30;
    const paddingReserve = 20;
    const availableForLines = Math.max(200, effectiveContainerHeight - headerReserve - footerReserve - paddingReserve);
    const lineCount = Math.max(1, layout.lines.length);
    const maxLineHeight = availableForLines / lineCount;
    const fontSizeFromHeight = maxLineHeight / MUSHAF_LINE_HEIGHT_EM;

    // On prend le minimum pour que la page tienne parfaitement en largeur ET en hauteur
    const fontSize = Math.min(fontSizeFromWidth, fontSizeFromHeight);
    const lineHeight = maxLineHeight > 0 && maxLineHeight < fontSize * MUSHAF_LINE_HEIGHT_EM
      ? maxLineHeight
      : fontSize * MUSHAF_LINE_HEIGHT_EM;

    const framed = isFramedPage(pageNumber);

    const ornamentColors: OrnamentColors = {
      accent: WALASR_GOLD_PALETTE.radiant,
      heading: theme.textPrimary,
      text: theme.textPrimary,
    };

    return (
      <View style={[styles.pageWrapper, { width: containerWidth }]}>
        {/* En-tête traditionnel de la page du Mushaf */}
        <View style={[styles.pageHeader, { width: textWidth }]}>
          <Text style={[styles.headerMetaText, { color: WALASR_GOLD_PALETTE.radiant }]}>
            {pageMeta ? `الجزء ${formatArabicPageNumber(pageMeta.juz)}` : ''}
          </Text>
          <Text style={[styles.headerSurahText, { color: theme.textPrimary }]}>
            {primarySurah ? `سورة ${primarySurah.arabic}` : ''}
          </Text>
        </View>

        {/* Cadre orné officiel du Mushaf de Médine avec le dégradé doré Wal-Asr */}
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={24}
          angle="diagonal"
          glow={true}
          innerBackgroundColor={theme.card}
          style={{
            width: textWidth,
          }}
          contentStyle={styles.textBlockContent}
        >
          {layout.lines.map((line, lineIdx) => {
            if (line.kind === 'surah') {
              const surahBandWidth = Math.round(innerContentWidth - 20);
              return (
                <View
                  key={`line-${lineIdx}`}
                  style={{
                    width: '100%',
                    alignItems: 'center',
                    marginTop: lineIdx === 0 ? 4 : 2,
                    marginBottom: 2,
                  }}
                >
                  <SurahBandRow
                    surah={line.surah}
                    width={surahBandWidth}
                    rowHeight={lineHeight * 1.15}
                    fontSize={fontSize}
                    colors={ornamentColors}
                  />
                </View>
              );
            }

            if (line.kind === 'basmalah') {
              return (
                <BasmalahRow
                  key={`line-${lineIdx}`}
                  width={innerContentWidth}
                  rowHeight={lineHeight}
                  fontSize={fontSize}
                  colors={ornamentColors}
                />
              );
            }

            return (
              <MushafLineComponent
                key={`line-${lineIdx}`}
                line={line}
                measureEm={measureEm}
                width={innerContentWidth}
                fontSize={fontSize}
                lineHeight={lineHeight}
                fontFamily={fontFamily ?? 'AmiriQuran'}
                framed={framed}
                activeSurah={activeSurah}
                activeAyah={activeAyah}
                activeWordIndex={activeWordIndex}
                onWordPress={onWordPress}
                onAyahPress={onAyahPress}
                textColor={theme.textPrimary}
                isDark={isDark}
              />
            );
          })}
        </GoldBorderCard>

        {/* Pied de page traditionnel avec numéro de page en chiffres arabes orientaux */}
        <View style={[styles.pageFooter, { width: textWidth }]}>
          <View style={styles.footerLine} />
          <View style={styles.footerNumberBadge}>
            <Text style={[styles.pageNumberArabic, { color: WALASR_GOLD_PALETTE.radiant }]}>
              {formatArabicPageNumber(pageNumber)}
            </Text>
            <Text style={[styles.pageNumberLatin, { color: theme.textSecondary }]}>
              ({pageNumber})
            </Text>
          </View>
          <View style={styles.footerLine} />
        </View>
      </View>
    );
  }, (prev, next) => {
    if (prev.pageNumber !== next.pageNumber) return false;
    if (prev.containerWidth !== next.containerWidth) return false;
    if (prev.containerHeight !== next.containerHeight) return false;

    const prevMeta = getPageMeta(prev.pageNumber);
    const hasActiveAyahPrev =
      prev.activeSurah != null &&
      prev.activeAyah != null &&
      (prevMeta?.surahNumbers.includes(prev.activeSurah) ?? false);
    const hasActiveAyahNext =
      next.activeSurah != null &&
      next.activeAyah != null &&
      (prevMeta?.surahNumbers.includes(next.activeSurah) ?? false);

    if (!hasActiveAyahPrev && !hasActiveAyahNext) {
      return true;
    }

    return (
      prev.activeSurah === next.activeSurah &&
      prev.activeAyah === next.activeAyah &&
      prev.activeWordIndex === next.activeWordIndex
    );
  });

// ---------------------------------------------------------------------------
// Rendu d'une ligne d'Ayah avec justification exacte sans troncature (...)
// ---------------------------------------------------------------------------

interface LineProps {
  line: MushafLine & { kind: 'ayah' };
  measureEm: number;
  width: number;
  fontSize: number;
  lineHeight: number;
  fontFamily: string;
  framed: boolean;
  activeSurah?: number;
  activeAyah?: number;
  activeWordIndex?: number | null;
  onWordPress?: (surah: number, ayah: number, wordPosition: number) => void;
  onAyahPress?: (surah: number, ayah: number) => void;
  textColor: string;
  isDark: boolean;
}

const MushafLineComponent = React.memo<LineProps>(
  ({
    line,
    measureEm,
    width,
    fontSize,
    lineHeight,
    fontFamily,
    framed,
    activeSurah,
    activeAyah,
    activeWordIndex,
    onWordPress,
    onAyahPress,
    textColor,
    isDark,
  }) => {
    const spaceEm = lineSpaceEm(line, measureEm, { framed });
    const space = spaceEm * fontSize;
    const lineWidth = line.natural * fontSize + space * lineGapCount(line);
    const boxWidth = lineWidth + fontSize * MUSHAF_LINE_BOX_SLACK_EM;
    const runRightEdge = (boxWidth - lineWidth) / 2 + lineWidth;

    const wordAt = (xFromRight: number): MushafWord | null => {
      let cursor = 0;
      for (const word of line.words) {
        cursor += word.advance * fontSize + space;
        if (xFromRight <= cursor) return word;
      }
      return line.words[line.words.length - 1] ?? null;
    };

    const gapStyle = {
      fontFamily: 'AmiriQuran',
      ...gapMetrics(spaceEm, fontSize),
    };

    // Vérifier si cette ligne contient le verset en cours de récitation
    const hasActiveAyah =
      activeSurah != null &&
      activeAyah != null &&
      line.words.some((w) => w.surah === activeSurah && w.ayah === activeAyah);

    // Décomposer la ligne en jetons (mots et espaces)
    const pieces = lineTokenStream(line);
    const nodes: React.ReactNode[] = [];

    pieces.forEach((piece, i) => {
      if (piece.kind === 'gap') {
        nodes.push(
          <Text key={i} style={gapStyle}>
            {'\u00A0'}
          </Text>
        );
        return;
      }

      nodes.push(piece.text);
    });

    const effectiveTextColor = hasActiveAyah
      ? '#121316'
      : textColor;

    return (
      <View
        style={[
          styles.lineBox,
          {
            height: lineHeight,
            backgroundColor: hasActiveAyah
              ? isDark
                ? 'rgba(207, 174, 104, 0.92)'
                : 'rgba(207, 174, 104, 0.90)'
              : 'transparent',
            borderColor: hasActiveAyah
              ? isDark
                ? '#E5C478'
                : '#B48C3C'
              : 'transparent',
            borderWidth: 1.5,
            borderRadius: 8,
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={(e) => {
            const w = wordAt(runRightEdge - e.nativeEvent.locationX);
            if (w) {
              if (onWordPress) {
                onWordPress(w.surah, w.ayah, w.position);
              } else if (onAyahPress) {
                onAyahPress(w.surah, w.ayah);
              }
            }
          }}
          style={{ width: boxWidth, height: lineHeight, justifyContent: 'center' }}
        >
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            ellipsizeMode="clip"
            style={[
              styles.lineText,
              {
                fontSize,
                lineHeight,
                fontFamily,
                color: effectiveTextColor,
                width: boxWidth,
              },
            ]}
          >
            {nodes}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  pageWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    flex: 1,
  },
  centerContainer: {
    height: 400,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(207, 174, 104, 0.45)',
    marginBottom: 4,
  },
  headerMetaText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  headerSurahText: {
    fontSize: 13,
    fontFamily: 'AmiriQuran',
    fontWeight: '700',
  },
  textBlockContent: {
    paddingHorizontal: 4,
    paddingTop: 8,
    paddingBottom: 8,
    alignItems: 'center',
    overflow: 'hidden',
  },
  lineBox: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 4,
  },
  lineText: {
    textAlign: 'center',
    writingDirection: 'rtl',
    includeFontPadding: false,
  },
  pageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    paddingHorizontal: 12,
    gap: 12,
  },
  footerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(207, 174, 104, 0.45)',
  },
  footerNumberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  pageNumberArabic: {
    fontSize: 14,
    fontFamily: 'AmiriQuran',
    fontWeight: '700',
  },
  pageNumberLatin: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
  },
});
