import AsyncStorage from '@react-native-async-storage/async-storage';

export interface TafsirEdition {
  id: string;
  name: string;
  arabicName: string;
  language: string;
  locale: 'ar' | 'en' | 'fr';
  author: string;
  rtl: boolean;
}

export const TAFSIR_EDITIONS: TafsirEdition[] = [
  {
    id: 'fr-tafsir-al-mukhtasar',
    name: 'Al-Mukhtasar (Français)',
    arabicName: 'المختصر في التفسير (فرنسي)',
    language: 'Français (Exégèse authentique)',
    locale: 'fr',
    author: "Centre Tafsir d'Études Coraniques",
    rtl: false,
  },
  {
    id: 'ar-tafsir-muyassar',
    name: 'Al-Tafsir Al-Muyassar',
    arabicName: 'التفسير الميسر',
    language: 'Arabe (Simple & clair)',
    locale: 'ar',
    author: 'Complexe Roi Fahd de Médine',
    rtl: true,
  },
  {
    id: 'ar-tafsir-ibn-kathir',
    name: 'Tafsir Ibn Kathir',
    arabicName: 'تفسير ابن كثير',
    language: 'Arabe (Classique complet)',
    locale: 'ar',
    author: 'Al-Hafiz Ibn Kathir',
    rtl: true,
  },
  {
    id: 'en-tafisr-ibn-kathir',
    name: 'Ibn Kathir (English)',
    arabicName: 'تفسير ابن كثير (إنجليزي)',
    language: 'Anglais (Abridged)',
    locale: 'en',
    author: 'Al-Hafiz Ibn Kathir',
    rtl: false,
  },
  {
    id: 'en-tafsir-maarif-ul-quran',
    name: 'Maarif-ul-Quran',
    arabicName: 'معارف القرآن',
    language: 'Anglais',
    locale: 'en',
    author: 'Mufti Muhammad Shafi',
    rtl: false,
  },
];

const DEFAULT_TAFSIR_EDITION_ID = 'fr-tafsir-al-mukhtasar';
const TAFSIR_PREF_KEY = '@walasr_preferred_tafsir_edition_v2';
const TAFSIR_CACHE_PREFIX = '@walasr_tafsir_cache_';

/**
 * Returns available Tafsir editions
 */
export function getAvailableTafsirEditions(): TafsirEdition[] {
  return TAFSIR_EDITIONS;
}

/**
 * Gets user's preferred edition ID from storage, adapting default to language
 */
export async function getPreferredTafsirEdition(userLocale: string = 'fr'): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(TAFSIR_PREF_KEY);
    if (saved && TAFSIR_EDITIONS.some((e) => e.id === saved)) {
      return saved;
    }
  } catch {}
  if (userLocale === 'ar') {
    return 'ar-tafsir-muyassar';
  }
  if (userLocale === 'en') {
    return 'en-tafisr-ibn-kathir';
  }
  return DEFAULT_TAFSIR_EDITION_ID;
}

/**
 * Saves user's preferred edition ID
 */
export async function setPreferredTafsirEdition(editionId: string): Promise<void> {
  try {
    await AsyncStorage.setItem(TAFSIR_PREF_KEY, editionId);
  } catch {}
}

export interface TafsirResult {
  surah: number;
  ayah: number;
  text: string;
  editionId: string;
  editionName: string;
  rtl: boolean;
}

/**
 * Fetches tafsir text for a given ayah with local AsyncStorage cache
 */
export async function loadTafsir(
  editionId: string,
  surah: number,
  ayah: number
): Promise<TafsirResult | null> {
  const edition = TAFSIR_EDITIONS.find((e) => e.id === editionId) || TAFSIR_EDITIONS[0];
  const cacheKey = `${TAFSIR_CACHE_PREFIX}${edition.id}_${surah}_${ayah}`;

  // 1. Check local cache
  try {
    const cached = await AsyncStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed?.text) {
        return {
          surah,
          ayah,
          text: cleanTafsirText(parsed.text),
          editionId: edition.id,
          editionName: edition.name,
          rtl: edition.rtl,
        };
      }
    }
  } catch {}

  // 2. Fetch according to edition source
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    let rawText = '';

    if (edition.id === 'fr-tafsir-al-mukhtasar') {
      // Exégèse complète Al-Mukhtasar en français via l'API officielle QuranEnc
      const url = `https://quranenc.com/api/v1/translation/aya/french_mokhtasar/${surah}/${ayah}`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) {
        return null;
      }
      const data = await res.json();
      rawText = data?.result?.translation?.trim() || '';
      if (data?.result?.footnotes && typeof data.result.footnotes === 'string' && data.result.footnotes.trim()) {
        rawText += `\n\nNotes :\n${data.result.footnotes.trim()}`;
      }
    } else {
      // Éditions classiques arabes et anglaises via jsDelivr CDN
      const url = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${edition.id}/${surah}/${ayah}.json`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) {
        return null;
      }
      const data = await res.json();
      rawText = data?.text?.trim() || '';
    }

    if (!rawText) {
      return null;
    }

    const cleanedText = cleanTafsirText(rawText);

    // Save to cache asynchronously
    AsyncStorage.setItem(cacheKey, JSON.stringify({ text: cleanedText })).catch(() => {});

    return {
      surah,
      ayah,
      text: cleanedText,
      editionId: edition.id,
      editionName: edition.name,
      rtl: edition.rtl,
    };
  } catch (err) {
    console.warn(`[tafsirService] Failed to load tafsir for ${surah}:${ayah}`, err);
    return null;
  }
}

/**
 * Cleans HTML artifacts or extra spacing that may be present in source JSON
 */
function cleanTafsirText(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, '') // strip HTML tags
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}
