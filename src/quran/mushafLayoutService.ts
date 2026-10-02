/**
 * mushafLayoutService.ts
 *
 * Moteur de disposition géométrique vectorielle et gestionnaire de polices
 * officielles KFGQPC (Complexe Roi Fahd de Médine) pour le Mushaf 604 pages.
 *
 * Calcule la justification typographique exacte (15 lignes par page)
 * et synchronise chaque glyphe de mot avec les données temporelles audio.
 */

import * as Font from 'expo-font';
import * as FileSystem from 'expo-file-system/legacy';

export type RawSegment = [number, number, number, number] | [number, number, number, number, number];

export type RawLine = {
  t: 'a' | 's' | 'b';
  x?: string;
  w?: RawSegment[];
  n?: number;
  a?: number[];
  c?: 1;
  s?: number;
};

export type RawPage = { p: number; m: number; l: RawLine[] };

export type MushafWord = {
  text: string;
  surah: number;
  ayah: number;
  position: number;
  isEnd: boolean;
  advance: number;
};

export type MushafLine =
  | { kind: 'surah'; surah: number }
  | { kind: 'basmalah'; surah: number }
  | {
      kind: 'ayah';
      words: MushafWord[];
      natural: number;
      centered: boolean;
    };

export type MushafPageLayout = {
  page: number;
  measure: number;
  lines: MushafLine[];
};

export type MushafLinePiece =
  | { kind: 'glyphs'; text: string; word: MushafWord; index: number }
  | { kind: 'gap'; inner: boolean; index: number };

export const MUSHAF_TOTAL_PAGES = 604;
export const MUSHAF_LINES_PER_PAGE = 15;

export const QPC_WORD_SPACE_EM = 0;
export const WORD_SPACE_EM = 0.25;
export const WORD_SPACE_MIN_EM = 0.2;
export const WORD_SPACE_MAX_EM = 0.75;
export const WORD_SPACE_CEILING_EM = 2;
export const MUSHAF_SPACE_ADVANCE_EM = 0.292;
export const MUSHAF_LINE_BOX_SLACK_EM = 0.5;

export const MUSHAF_INK_RIGHT_EM = 0.36;
export const MUSHAF_INK_LEFT_EM = 0.2;
export const MUSHAF_PAGE_INSET_EM = 0.4;
export const MUSHAF_LINE_HEIGHT_EM = 1.95;

export function isFramedPage(page: number): boolean {
  return page === 1 || page === 2;
}

let rawPagesData: RawPage[] | null = null;
const decodedCache = new Map<number, MushafPageLayout>();
const fontLoadingPromises = new Map<number, Promise<string | null>>();

function loadRawPages(): RawPage[] {
  if (!rawPagesData) {
    rawPagesData = require('../data/quran/mushaf_layout_v2.json') as RawPage[];
  }
  return rawPagesData;
}

function decodeLine(line: RawLine): MushafLine | null {
  if (line.t === 's' || line.t === 'b') {
    return {
      kind: line.t === 's' ? 'surah' : 'basmalah',
      surah: line.s ?? 0,
    };
  }
  const tokens = (line.x ?? '').split('|').filter(Boolean);
  const advances = line.a ?? [];
  const words: MushafWord[] = [];
  let i = 0;
  for (const seg of line.w ?? []) {
    const [surah, ayah, first, count, isEnd] = seg;
    for (let k = 0; k < count; k++) {
      const text = tokens[i++];
      if (text == null) break;
      words.push({
        text,
        advance: advances[i - 1] ?? 0,
        surah,
        ayah,
        position: first + k,
        isEnd: isEnd === 1 && k === count - 1,
      });
    }
  }
  if (words.length === 0) return null;
  return {
    kind: 'ayah',
    words,
    natural: line.n ?? 0,
    centered: line.c === 1,
  };
}

export function getPageLayout(pageNumber: number): MushafPageLayout | null {
  if (pageNumber < 1 || pageNumber > MUSHAF_TOTAL_PAGES) return null;
  if (decodedCache.has(pageNumber)) {
    return decodedCache.get(pageNumber)!;
  }

  const pages = loadRawPages();
  let entry = pages[pageNumber - 1];
  if (!entry || entry.p !== pageNumber) {
    entry = pages.find((p) => p.p === pageNumber) as RawPage;
    if (!entry) return null;
  }

  const lines = entry.l
    .map(decodeLine)
    .filter((l): l is MushafLine => l != null);

  const layout: MushafPageLayout = {
    page: entry.p,
    measure: entry.m,
    lines,
  };

  decodedCache.set(pageNumber, layout);

  // Keep memory cache bounded
  if (decodedCache.size > 30) {
    const oldestKey = decodedCache.keys().next().value;
    if (oldestKey !== undefined) decodedCache.delete(oldestKey);
  }

  return layout;
}

export function lineGapCount(line: MushafLine): number {
  return line.kind === 'ayah' ? Math.max(0, line.words.length - 1) : 0;
}

export function pageMeasureEm(layout: MushafPageLayout): number {
  const nominal = isFramedPage(layout.page) ? WORD_SPACE_EM : QPC_WORD_SPACE_EM;
  let widest = 0;
  for (const line of layout.lines) {
    if (line.kind !== 'ayah') continue;
    const drawn = line.natural + nominal * lineGapCount(line);
    if (drawn > widest) widest = drawn;
  }
  return widest > 0 ? widest : layout.measure;
}

export function pageBlockEm(layout: MushafPageLayout): number {
  return pageMeasureEm(layout) + MUSHAF_LINE_BOX_SLACK_EM;
}

export function lineSpaceEm(
  line: MushafLine,
  measureEm: number,
  opts?: { framed?: boolean }
): number {
  if (line.kind !== 'ayah') return WORD_SPACE_EM;
  const gaps = lineGapCount(line);
  const nominal = opts?.framed ? WORD_SPACE_EM : QPC_WORD_SPACE_EM;
  if (gaps === 0 || line.centered) return nominal;

  const required = (measureEm - line.natural) / gaps;
  if (opts?.framed) {
    if (required > WORD_SPACE_MAX_EM) return WORD_SPACE_EM;
    return required < WORD_SPACE_MIN_EM ? WORD_SPACE_MIN_EM : required;
  }

  if (required < nominal) return nominal;
  return Math.min(required, WORD_SPACE_CEILING_EM);
}

export type MushafGapMetrics = { fontSize: number; letterSpacing: number };

export function gapMetrics(spaceEm: number, fontSize: number): MushafGapMetrics {
  const target = Math.max(0, spaceEm) * fontSize;
  const scale = Math.min(1, Math.max(0, spaceEm) / MUSHAF_SPACE_ADVANCE_EM);
  const gapFontSize = Math.max(1, fontSize * scale);
  return {
    fontSize: gapFontSize,
    letterSpacing: Math.max(0, target - MUSHAF_SPACE_ADVANCE_EM * gapFontSize),
  };
}

export function lineTokenStream(line: MushafLine): MushafLinePiece[] {
  if (line.kind !== 'ayah') return [];
  const pieces: MushafLinePiece[] = [];
  line.words.forEach((word, i) => {
    if (i > 0) pieces.push({ kind: 'gap', inner: false, index: i });
    word.text.split(' ').forEach((text, k) => {
      if (k > 0) pieces.push({ kind: 'gap', inner: true, index: i });
      pieces.push({ kind: 'glyphs', text, word, index: i });
    });
  });
  return pieces;
}

// ---------------------------------------------------------------------------
// Font Loader KFGQPC (QCF v2)
// ---------------------------------------------------------------------------

export const pad3 = (page: number) => String(page).padStart(3, '0');

export function getPageFontFamily(page: number): string {
  return `QCF2${pad3(page)}`;
}

export function isPageFontLoaded(page: number): boolean {
  const family = getPageFontFamily(page);
  return Font.isLoaded(family);
}

/**
 * Télécharge et enregistre dynamiquement la police vectorielle officielle KFGQPC
 * pour une page donnée du Mushaf.
 */
export async function ensurePageFont(page: number): Promise<string | null> {
  const family = getPageFontFamily(page);
  if (Font.isLoaded(family)) {
    return family;
  }

  if (fontLoadingPromises.has(page)) {
    return fontLoadingPromises.get(page)!;
  }

  const promise = (async () => {
    try {
      const fileName = `${family}.ttf`;
      const localDir = `${FileSystem.documentDirectory || FileSystem.cacheDirectory}quran/fonts/v2/`;
      const localPath = `${localDir}${fileName}`;

      // 1. Vérifier si le fichier existe déjà localement
      const info = await FileSystem.getInfoAsync(localPath);
      if (!info.exists || !info.size || info.size < 5000) {
        await FileSystem.makeDirectoryAsync(localDir, { intermediates: true }).catch(() => {});
        const url = `https://github.com/MihrabHQ/Mihrab/releases/download/mushaf-fonts-v2/${fileName}`;
        const res = await FileSystem.downloadAsync(url, localPath);
        if (res.status !== 200) {
          return null;
        }
      }

      // 2. Enregistrer la police dans Expo Font
      await Font.loadAsync({
        [family]: localPath,
      });

      return family;
    } catch (err) {
      console.warn(`[mushafLayoutService] Failed to load font for page ${page}:`, err);
      return null;
    } finally {
      fontLoadingPromises.delete(page);
    }
  })();

  fontLoadingPromises.set(page, promise);
  return promise;
}

/**
 * Préchauffe et télécharge en tâche de fond les polices des pages adjacentes
 * pour rendre le défilement de pages instantané sans latence.
 */
export function warmAround(page: number, radius = 2): void {
  for (let d = 1; d <= radius; d++) {
    const next = page + d;
    const prev = page - d;
    if (next <= MUSHAF_TOTAL_PAGES && !isPageFontLoaded(next)) {
      void ensurePageFont(next);
    }
    if (prev >= 1 && !isPageFontLoaded(prev)) {
      void ensurePageFont(prev);
    }
  }
}
