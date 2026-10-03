/**
 * timingService.ts
 *
 * Moteur de synchronisation audio-texte au mot près (Word-by-Word Alignment)
 * pour le Saint Coran dans Wal-Asr.
 *
 * Utilise les données de segmentation temporelle officielles en millisecondes
 * (corpus quran-align / Quran.com), 100% compatibles avec les récitateurs d'EveryAyah.
 */

import * as FileSystem from 'expo-file-system/legacy';
import { Reciter } from './types';
import { getReciter } from './recitersCatalog';

/**
 * Format d'un segment de mot : [segmentIndex, wordNumber, startMs, endMs]
 * Exemple : [0, 1, 60, 610] -> Mot 1 commence à 60 ms et se termine à 610 ms.
 */
export type WordTimingSegment = [number, number, number, number];

export type SurahAyahTimingsMap = Record<string, WordTimingSegment[]>;

// Cache en mémoire pour les timings du récitateur actif
const timingsMemoryCache = new Map<string, SurahAyahTimingsMap>();
const pendingDownloads = new Map<string, Promise<SurahAyahTimingsMap | null>>();

const TIMINGS_BASE_URL = 'https://github.com/MihrabHQ/Mihrab/releases/download/quran-timings-v1';

/**
 * Chemin de stockage local du fichier de timings d'un récitateur.
 */
function getLocalTimingPath(reciterFolder: string): string {
  const dir = `${FileSystem.documentDirectory || FileSystem.cacheDirectory}quran/timings/`;
  return `${dir}${reciterFolder}.timings.json`;
}

/**
 * Charge les timings d'un récitateur (depuis la mémoire, le cache disque, ou téléchargement).
 */
export async function loadReciterTimings(reciterFolder: string): Promise<SurahAyahTimingsMap | null> {
  if (timingsMemoryCache.has(reciterFolder)) {
    return timingsMemoryCache.get(reciterFolder)!;
  }

  if (pendingDownloads.has(reciterFolder)) {
    return pendingDownloads.get(reciterFolder)!;
  }

  const promise = (async () => {
    const localPath = getLocalTimingPath(reciterFolder);

    try {
      // 1. Vérifier si le fichier est déjà présent en cache disque
      const info = await FileSystem.getInfoAsync(localPath);
      if (info.exists && info.size && info.size > 10000) {
        const content = await FileSystem.readAsStringAsync(localPath);
        const parsed = JSON.parse(content) as SurahAyahTimingsMap;
        timingsMemoryCache.set(reciterFolder, parsed);
        return parsed;
      }

      // 2. Créer le dossier parent si nécessaire
      const dir = localPath.substring(0, localPath.lastIndexOf('/') + 1);
      await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => { });

      // 3. Télécharger le fichier de timings (~1.3 Mo pour tout le Coran)
      const remoteUrl = `${TIMINGS_BASE_URL}/${reciterFolder}.timings.json`;
      const downloadRes = await FileSystem.downloadAsync(remoteUrl, localPath);

      if (downloadRes.status === 200) {
        const content = await FileSystem.readAsStringAsync(localPath);
        const parsed = JSON.parse(content) as SurahAyahTimingsMap;
        timingsMemoryCache.set(reciterFolder, parsed);
        return parsed;
      }
    } catch (err) {
      console.warn(`[timingService] Could not load timings for ${reciterFolder}:`, err);
    } finally {
      pendingDownloads.delete(reciterFolder);
    }

    return null;
  })();

  pendingDownloads.set(reciterFolder, promise);
  return promise;
}

/**
 * Recherche binaire O(log W) du mot actif pour une sourate, un verset et un instant T en ms.
 * Temps d'exécution : < 0.005 ms.
 *
 * @returns Le numéro du mot (1-indexé) prononcé à cet instant précis, ou null si silence/aucun mot.
 */
export function getActiveWordAtMs(
  surahNumber: number,
  ayahNumber: number,
  currentTimeMs: number,
  reciterFolder: string
): number | null {
  const timings = timingsMemoryCache.get(reciterFolder);
  if (!timings) return null;

  const key = `${surahNumber}:${ayahNumber}`;
  const segments = timings[key];
  if (!segments || segments.length === 0) return null;

  let lo = 0;
  let hi = segments.length - 1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const seg = segments[mid];
    const startMs = seg[2];
    const endMs = seg[3];

    if (currentTimeMs >= startMs && currentTimeMs <= endMs) {
      return seg[1]; // Numéro de mot (1-based)
    }

    if (currentTimeMs < startMs) {
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }

  return null;
}

/**
 * Renvoie le temps de départ (en ms) d'un mot précis dans un verset.
 * Utilisé pour sauter directement à un mot lors d'un tap sur le texte.
 */
export function getWordStartMs(
  surahNumber: number,
  ayahNumber: number,
  wordNumber: number,
  reciterFolder: string
): number | null {
  const timings = timingsMemoryCache.get(reciterFolder);
  if (!timings) return null;

  const key = `${surahNumber}:${ayahNumber}`;
  const segments = timings[key];
  if (!segments) return null;

  const found = segments.find((seg) => seg[1] === wordNumber);
  return found ? found[2] : null;
}

/**
 * Découpe un verset arabe en liste de mots propres pour le surlignage individuel.
 */
export function splitAyahIntoWords(arabicText: string): string[] {
  if (!arabicText) return [];
  // Découpage par espace en préservant chaque mot avec son tashkeel
  return arabicText.trim().split(/\s+/);
}
