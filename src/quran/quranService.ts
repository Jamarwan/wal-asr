import AsyncStorage from '@react-native-async-storage/async-storage';
import { Asset } from 'expo-asset';
import { Appearance } from 'react-native';
import { SURAH_LOADERS } from './surahLoaders';
import { SURAHS_CATALOG, getSurahMeta } from './surahsCatalog';
import { AyahData, QuranAudioStatus, Reciter, SurahDetail, SurahMeta } from './types';
import { DEFAULT_RECITER_ID, getAyahAudioUrl, getReciter, normalizeReciterId } from './recitersCatalog';
import { getSettings } from '../lib/settingsService';
import { getJuzForAyah } from './juzCatalog';
import { isSajdaAyah } from './sajdaCatalog';
import { findPageForAyah } from './mushafPagesCatalog';
import { getActiveWordAtMs, getWordStartMs, loadReciterTimings } from './timingService';
import { VolumeService } from '../native/VolumeModule';
import { toArabicDigits } from '../lib/i18n/translations';

// Clé de persistance de la dernière position d'écoute/lecture
const LAST_POSITION_STORAGE_KEY = '@walasr_quran_last_position';
let lastKnownSurahNumber: number = 1;
let lastKnownAyahNumber: number = 1;

/**
 * Charge la dernière position sauvegardée (sourate et verset)
 */
export async function loadLastQuranPosition(): Promise<{ surahNumber: number; ayahNumber: number }> {
  try {
    const raw = await AsyncStorage.getItem(LAST_POSITION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.surahNumber && parsed.surahNumber >= 1 && parsed.surahNumber <= 114) {
        lastKnownSurahNumber = parsed.surahNumber;
        lastKnownAyahNumber = parsed.ayahNumber && parsed.ayahNumber >= 1 ? parsed.ayahNumber : 1;
      }
    }
  } catch (err) {
    console.warn('[quranService] Failed to load last position:', err);
  }
  return { surahNumber: lastKnownSurahNumber, ayahNumber: lastKnownAyahNumber };
}

// Initialise immédiatement en tâche de fond
loadLastQuranPosition().catch(() => {});

/**
 * Sauvegarde la position courante dans AsyncStorage
 */
export async function saveLastQuranPosition(surahNumber: number, ayahNumber: number = 1): Promise<void> {
  if (surahNumber < 1 || surahNumber > 114) return;
  lastKnownSurahNumber = surahNumber;
  lastKnownAyahNumber = ayahNumber;
  try {
    await AsyncStorage.setItem(
      LAST_POSITION_STORAGE_KEY,
      JSON.stringify({ surahNumber, ayahNumber, timestamp: Date.now() })
    );
  } catch (err) {
    console.warn('[quranService] Failed to save last position:', err);
  }
}

/**
 * Renvoie la dernière position connue en mémoire
 */
export function getLastKnownPosition(): { surahNumber: number; ayahNumber: number } {
  return {
    surahNumber: currentSurahNumber || lastKnownSurahNumber || 1,
    ayahNumber: currentAyahNumber || lastKnownAyahNumber || 1,
  };
}

// In-memory cache for parsed surahs
const surahCache = new Map<number, SurahDetail>();

/**
 * Loads a surah with its Arabic text and translations (FR default + EN secondary).
 * Guarantee: 100% faithful to Tanzil Uthmani text and Hamidullah French translation.
 */
export async function loadSurah(surahNumber: number): Promise<SurahDetail | null> {
  if (surahNumber < 1 || surahNumber > 114) {
    return null;
  }

  if (surahCache.has(surahNumber)) {
    return surahCache.get(surahNumber)!;
  }

  const meta = getSurahMeta(surahNumber);
  if (!meta) return null;

  const loader = SURAH_LOADERS[surahNumber];
  if (!loader) return null;

  try {
    const rawData = loader();
    const arabicVerses: string[] = rawData.arabic || [];
    const frVerses: string[] = rawData.translation || [];
    const enVerses: string[] = rawData.translationEn || [];

    const ayahs: AyahData[] = arabicVerses.map((arabic, index) => {
      const ayahNum = index + 1;
      return {
        surahNumber,
        ayahNumber: ayahNum,
        arabic,
        translationFr: frVerses[index] || '',
        translationEn: enVerses[index] || '',
        juzNumber: getJuzForAyah(surahNumber, ayahNum),
        isSajda: Boolean(isSajdaAyah(surahNumber, ayahNum)),
      };
    });

    const detail: SurahDetail = {
      meta,
      ayahs,
    };

    surahCache.set(surahNumber, detail);
    return detail;
  } catch (err) {
    console.error(`[quranService] Error loading surah ${surahNumber}:`, err);
    return null;
  }
}

/**
 * Filter surahs for search input
 */
export function searchSurahs(query: string): SurahMeta[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...SURAHS_CATALOG];

  // If query is a pure number
  const num = parseInt(q, 10);
  if (!isNaN(num) && num >= 1 && num <= 114) {
    return SURAHS_CATALOG.filter((s) => s.number === num);
  }

  const cleanQuery = q.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  return SURAHS_CATALOG.filter((s) => {
    const cleanRomanized = s.romanized.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const cleanFrench = s.french.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const cleanEnglish = s.english.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const arabic = s.arabic;

    return (
      cleanRomanized.includes(cleanQuery) ||
      cleanFrench.includes(cleanQuery) ||
      cleanEnglish.includes(cleanQuery) ||
      arabic.includes(q) ||
      String(s.number).includes(q)
    );
  });
}

// ==========================================
// AUDIO PLAYBACK SUBSYSTEM (expo-audio)
// ==========================================

function getAudioModule(): any {
  try {
    const hasNative = !!(globalThis as any)?.expo?.modules?.ExpoAudio;
    if (!hasNative) {
      return null;
    }
    return require('expo-audio');
  } catch {
    return null;
  }
}

let isAudioModeConfigured = false;
async function ensureAudioModeConfigured() {
  if (isAudioModeConfigured) return;
  try {
    const audioMod = getAudioModule();
    if (audioMod && typeof audioMod.setAudioModeAsync === 'function') {
      await audioMod.setAudioModeAsync({
        shouldPlayInBackground: true,
        playsInSilentMode: true,
        interruptionMode: 'doNotMix',
      });
      isAudioModeConfigured = true;
    }
  } catch (err) {
    console.warn('[quranService] setAudioModeAsync warning:', err);
  }
}

let activePlayer: any = null;
let playbackStatusSubscription: { remove: () => void } | null = null;
let mediaControlSubscription: { remove: () => void } | null = null;
let playbackGeneration = 0;
let lockScreenControlsActive = false;
let currentReciterId = normalizeReciterId(getSettings()?.quranSettings?.reciterId);
let currentSurahNumber: number | null = null;
let currentAyahNumber: number | null = null;
let isAudioPlaying = false;
let isAudioLoading = false;
let continuousPlay = true;
let isStandaloneAyah = false;
let currentVolume = VolumeService.getCurrentStatus().volume;
let isAudioMuted = VolumeService.getCurrentStatus().isMuted;
let currentAudioPositionMs = 0;
let currentActiveWordIndex: number | null = null;
let currentPlaybackRate = 1.0;
let sleepTimerInterval: any = null;
let sleepTimerMode: number | 'end_of_surah' | null = null;
let sleepTimerRemainingSec: number | null = null;

function clearPlayerLockScreenControls(player: any) {
  try {
    if (typeof player.clearLockScreenControls === 'function') {
      player.clearLockScreenControls();
    }
  } catch (err) {
    console.warn('[quranService] Failed to clear lock screen controls:', err);
  }
}

function getQuranLockScreenOptions() {
  const language = getSettings().language;
  return {
    showPreviousTrack: true,
    showNextTrack: true,
    isRTL: language === 'ar',
    previousTrackTitle: language === 'ar' ? 'السابق' : language === 'en' ? 'Previous' : 'Précédent',
    nextTrackTitle: language === 'ar' ? 'التالي' : language === 'en' ? 'Next' : 'Suivant',
    playTitle: language === 'ar' ? 'تشغيل' : language === 'en' ? 'Play' : 'Lire',
    pauseTitle: language === 'ar' ? 'إيقاف مؤقت' : language === 'en' ? 'Pause' : 'Pause',
  };
}

const QURAN_MEDIA_ARTWORKS = {
  dark: require('../../assets/quran-media-artwork-dark.png'),
  celeste: require('../../assets/quran-media-artwork-light-celeste.png'),
  bordeaux: require('../../assets/quran-media-artwork-light-bordeaux.png'),
  cafe: require('../../assets/quran-media-artwork-light-cafe.png'),
};
type QuranMediaArtworkTheme = keyof typeof QURAN_MEDIA_ARTWORKS;
const quranMediaArtworkUris: Partial<Record<QuranMediaArtworkTheme, string>> = {};

async function getQuranMediaArtworkUrl(): Promise<string> {
  const { themeMode, goldTheme } = getSettings();
  const isDark = themeMode === 'auto'
    ? Appearance.getColorScheme() !== 'light'
    : themeMode === 'dark';
  const theme: QuranMediaArtworkTheme = isDark
    ? 'dark'
    : goldTheme === 'bordeaux'
    ? 'bordeaux'
    : goldTheme === 'cafe'
    ? 'cafe'
    : 'celeste';
  const cachedUri = quranMediaArtworkUris[theme];
  if (cachedUri) return cachedUri;

  const asset = Asset.fromModule(QURAN_MEDIA_ARTWORKS[theme]);
  await asset.downloadAsync();
  if (!asset.localUri) {
    throw new Error(`Quran ${theme} media artwork was not downloaded to a local file.`);
  }
  quranMediaArtworkUris[theme] = asset.localUri;
  return asset.localUri;
}

async function getQuranLockScreenMetadata(surahNumber: number, ayahNumber: number) {
  const meta = getSurahMeta(surahNumber);
  const language = getSettings().language;
  const surahName = meta
    ? language === 'ar'
      ? meta.arabic
      : language === 'en'
      ? meta.english
      : meta.french
    : null;
  const reference = language === 'ar'
    ? `\u2066${toArabicDigits(`${surahNumber}:${ayahNumber}`)}\u2069`
    : `${surahNumber}:${ayahNumber}`;
  const metadata = {
    title: surahName
      ? language === 'ar'
        ? `\u2067${surahName} · ${reference}\u2069`
        : `${surahName} · ${reference}`
      : language === 'ar'
      ? `\u2067القرآن · ${reference}\u2069`
      : language === 'en'
      ? `Qur'an · ${reference}`
      : `Coran · ${reference}`,
  };
  try {
    return { ...metadata, artworkUrl: await getQuranMediaArtworkUrl() };
  } catch (err) {
    console.warn('[quranService] Failed to load St Coran media artwork:', err);
    return metadata;
  }
}

export async function refreshQuranLockScreenMetadata(): Promise<void> {
  const player = activePlayer;
  const surahNumber = currentSurahNumber;
  const ayahNumber = currentAyahNumber;
  const generation = playbackGeneration;
  if (
    !player ||
    !lockScreenControlsActive ||
    !surahNumber ||
    !ayahNumber ||
    typeof player.setActiveForLockScreen !== 'function'
  ) {
    return;
  }

  const metadata = await getQuranLockScreenMetadata(surahNumber, ayahNumber);
  if (player === activePlayer && generation === playbackGeneration && lockScreenControlsActive) {
    player.setActiveForLockScreen(true, metadata, getQuranLockScreenOptions());
  }
}

Appearance.addChangeListener(() => {
  if (getSettings().themeMode === 'auto') {
    refreshQuranLockScreenMetadata().catch((err) => {
      console.warn('[quranService] Failed to refresh media artwork after appearance change:', err);
    });
  }
});

function disposeActivePlayer() {
  playbackGeneration += 1;
  playbackStatusSubscription?.remove();
  playbackStatusSubscription = null;
  mediaControlSubscription?.remove();
  mediaControlSubscription = null;
  if (!activePlayer) return;

  if (lockScreenControlsActive) {
    clearPlayerLockScreenControls(activePlayer);
  }
  try {
    activePlayer.pause();
    activePlayer.remove();
  } catch (err) {
    console.warn('[quranService] Failed to dispose Quran audio player:', err);
  }
  activePlayer = null;
  lockScreenControlsActive = false;
}

// Synchronize automatically with phone hardware buttons & external volume changes
VolumeService.addListener((status) => {
  currentVolume = status.volume;
  isAudioMuted = status.isMuted;
  if (activePlayer) {
    if (VolumeService.isAvailable()) {
      applyPlayerVolume(activePlayer, 1.0, isAudioMuted);
    } else {
      applyPlayerVolume(activePlayer, currentVolume, isAudioMuted);
    }
  }
  notifyAudioListeners();
});

function applyPlayerVolume(player: any, vol: number, muted: boolean) {
  if (!player) return;
  const effectiveVol = muted ? 0 : vol;
  try {
    if ('volume' in player) {
      player.volume = effectiveVol;
    } else if (typeof player.setVolume === 'function') {
      player.setVolume(effectiveVol);
    }
  } catch { }
  try {
    if ('muted' in player) {
      player.muted = muted;
    } else if (typeof player.setIsMutedAsync === 'function') {
      player.setIsMutedAsync(muted);
    }
  } catch { }
}

const audioListeners = new Set<(status: QuranAudioStatus) => void>();

function notifyAudioListeners() {
  const mushafPage =
    currentSurahNumber && currentAyahNumber
      ? findPageForAyah(currentSurahNumber, currentAyahNumber)
      : undefined;

  const status: QuranAudioStatus = {
    isPlaying: isAudioPlaying,
    isLoading: isAudioLoading,
    surahNumber: currentSurahNumber,
    ayahNumber: currentAyahNumber,
    reciterId: currentReciterId,
    volume: currentVolume,
    isMuted: isAudioMuted,
    currentTimeMs: currentAudioPositionMs,
    activeWordIndex: currentActiveWordIndex,
    mushafPageNumber: mushafPage,
    playbackRate: currentPlaybackRate,
    sleepTimerMode,
    sleepTimerRemainingSec,
    isStandaloneAyah,
  };
  audioListeners.forEach((cb) => {
    try {
      cb(status);
    } catch { }
  });
}

export function subscribeQuranAudio(callback: (status: QuranAudioStatus) => void): () => void {
  audioListeners.add(callback);
  callback({
    isPlaying: isAudioPlaying,
    isLoading: isAudioLoading,
    surahNumber: currentSurahNumber,
    ayahNumber: currentAyahNumber,
    reciterId: currentReciterId,
    volume: currentVolume,
    isMuted: isAudioMuted,
    playbackRate: currentPlaybackRate,
    sleepTimerMode,
    sleepTimerRemainingSec,
    isStandaloneAyah,
  });
  return () => {
    audioListeners.delete(callback);
  };
}

export function getCurrentAudioStatus(): QuranAudioStatus {
  return {
    isPlaying: isAudioPlaying,
    isLoading: isAudioLoading,
    surahNumber: currentSurahNumber,
    ayahNumber: currentAyahNumber,
    reciterId: currentReciterId,
    volume: currentVolume,
    isMuted: isAudioMuted,
    playbackRate: currentPlaybackRate,
    sleepTimerMode,
    sleepTimerRemainingSec,
    isStandaloneAyah,
  };
}

export async function restoreLastQuranPosition(): Promise<{ surahNumber: number; ayahNumber: number }> {
  const savedPosition = await loadLastQuranPosition();
  const surahMeta = getSurahMeta(savedPosition.surahNumber);
  const surahNumber = surahMeta ? savedPosition.surahNumber : 1;
  const ayahNumber = surahMeta
    ? Math.max(1, Math.min(savedPosition.ayahNumber, surahMeta.ayahCount))
    : 1;

  lastKnownSurahNumber = surahNumber;
  lastKnownAyahNumber = ayahNumber;

  if (surahNumber !== savedPosition.surahNumber || ayahNumber !== savedPosition.ayahNumber) {
    await saveLastQuranPosition(surahNumber, ayahNumber);
  }

  return { surahNumber, ayahNumber };
}

export function setPlaybackRate(rate: number) {
  currentPlaybackRate = rate;
  if (activePlayer) {
    try {
      if ('playbackRate' in activePlayer) {
        activePlayer.playbackRate = rate;
      } else if (typeof activePlayer.setPlaybackRate === 'function') {
        activePlayer.setPlaybackRate(rate);
      }
    } catch { }
  }
  notifyAudioListeners();
}

export function setSleepTimer(mode: number | 'end_of_surah' | null) {
  if (sleepTimerInterval) {
    clearInterval(sleepTimerInterval);
    sleepTimerInterval = null;
  }
  sleepTimerMode = mode;
  if (typeof mode === 'number' && mode > 0) {
    sleepTimerRemainingSec = mode * 60;
    sleepTimerInterval = setInterval(() => {
      if (sleepTimerRemainingSec !== null && sleepTimerRemainingSec > 0) {
        sleepTimerRemainingSec -= 1;
        notifyAudioListeners();
        if (sleepTimerRemainingSec <= 0) {
          if (sleepTimerInterval) {
            clearInterval(sleepTimerInterval);
            sleepTimerInterval = null;
          }
          sleepTimerMode = null;
          sleepTimerRemainingSec = null;
          pauseQuranAudio();
        }
      }
    }, 1000);
  } else {
    sleepTimerRemainingSec = null;
  }
  notifyAudioListeners();
}

export function setAudioVolume(volume: number) {
  currentVolume = Math.max(0, Math.min(1, volume));
  if (currentVolume > 0 && isAudioMuted) {
    isAudioMuted = false;
  }
  if (VolumeService.isAvailable()) {
    VolumeService.setVolume(currentVolume, false);
    if (activePlayer) {
      applyPlayerVolume(activePlayer, 1.0, isAudioMuted);
    }
  } else {
    applyPlayerVolume(activePlayer, currentVolume, isAudioMuted);
  }
  notifyAudioListeners();
}

export function toggleAudioMute() {
  isAudioMuted = !isAudioMuted;
  if (VolumeService.isAvailable()) {
    VolumeService.setMuted(isAudioMuted);
    if (activePlayer) {
      applyPlayerVolume(activePlayer, 1.0, isAudioMuted);
    }
  } else {
    applyPlayerVolume(activePlayer, currentVolume, isAudioMuted);
  }
  notifyAudioListeners();
}

export function setAudioMuted(muted: boolean) {
  isAudioMuted = muted;
  if (VolumeService.isAvailable()) {
    VolumeService.setMuted(isAudioMuted);
    if (activePlayer) {
      applyPlayerVolume(activePlayer, 1.0, isAudioMuted);
    }
  } else {
    applyPlayerVolume(activePlayer, currentVolume, isAudioMuted);
  }
  notifyAudioListeners();
}

export async function setReciter(reciterId: string, reloadIfPlaying: boolean = true) {
  const norm = normalizeReciterId(reciterId);
  const changed = currentReciterId !== norm;
  currentReciterId = norm;

  if (changed) {
    if (reloadIfPlaying && currentSurahNumber && currentAyahNumber && isAudioPlaying) {
      await playAyah(currentSurahNumber, currentAyahNumber, currentReciterId);
    } else if (activePlayer && lockScreenControlsActive) {
      await refreshQuranLockScreenMetadata();
    } else {
      notifyAudioListeners();
    }
  } else {
    notifyAudioListeners();
  }
}

export function setContinuousPlayback(enabled: boolean) {
  continuousPlay = enabled;
}

export async function stopQuranAudio() {
  disposeActivePlayer();
  isAudioPlaying = false;
  isAudioLoading = false;
  currentSurahNumber = null;
  currentAyahNumber = null;
  currentAudioPositionMs = 0;
  currentActiveWordIndex = null;
  isStandaloneAyah = false;
  continuousPlay = true;
  notifyAudioListeners();
}

export async function pauseQuranAudio() {
  if (activePlayer && isAudioPlaying) {
    try {
      activePlayer.pause();
    } catch { }
    isAudioPlaying = false;
    notifyAudioListeners();
  }
}

export async function resumeQuranAudio() {
  if (activePlayer && !isAudioPlaying) {
    try {
      activePlayer.play();
      isAudioPlaying = true;
      notifyAudioListeners();
    } catch { }
  } else if (currentSurahNumber && currentAyahNumber) {
    await playAyah(currentSurahNumber, currentAyahNumber, currentReciterId);
  }
}

/**
 * Plays a specific ayah. If already playing this ayah, toggles pause/play.
 */
export async function togglePlayAyah(
  surahNumber: number,
  ayahNumber: number,
  reciterId?: string
) {
  const effectiveReciter = normalizeReciterId(reciterId || currentReciterId);
  if (
    currentSurahNumber === surahNumber &&
    currentAyahNumber === ayahNumber &&
    effectiveReciter === currentReciterId &&
    activePlayer
  ) {
    if (isAudioPlaying) {
      await pauseQuranAudio();
    } else {
      await resumeQuranAudio();
    }
    return;
  }

  await playAyah(surahNumber, ayahNumber, effectiveReciter);
}

/**
 * Plays a single ayah without autoplaying the next ayah and without opening the floating player.
 */
export async function playSingleAyah(
  surahNumber: number,
  ayahNumber: number,
  reciterId?: string
) {
  const effectiveReciter = normalizeReciterId(reciterId || currentReciterId);
  await playAyah(surahNumber, ayahNumber, effectiveReciter, { standalone: true });
}

/**
 * Toggles start / stop for a single standalone ayah (e.g. Verset du Jour).
 * Ne déclenche pas le grand lecteur et arrête immédiatement la lecture si déjà active.
 */
export async function togglePlaySingleAyah(
  surahNumber: number,
  ayahNumber: number,
  reciterId?: string
) {
  const effectiveReciter = normalizeReciterId(reciterId || currentReciterId);
  if (
    currentSurahNumber === surahNumber &&
    currentAyahNumber === ayahNumber &&
    effectiveReciter === currentReciterId &&
    isAudioPlaying
  ) {
    await stopQuranAudio();
    return;
  }

  await playSingleAyah(surahNumber, ayahNumber, effectiveReciter);
}

/**
 * Plays a specific ayah and automatically triggers the next ayah when finished.
 */
export async function playAyah(
  surahNumber: number,
  ayahNumber: number,
  reciterId?: string,
  options?: { standalone?: boolean }
) {
  const generation = ++playbackGeneration;
  playbackStatusSubscription?.remove();
  playbackStatusSubscription = null;
  if (activePlayer) {
    try {
      activePlayer.pause();
    } catch (err) {
      console.warn('[quranService] Failed to pause previous ayah before replacing it:', err);
    }
  }

  if (options?.standalone) {
    isStandaloneAyah = true;
    continuousPlay = false;
  } else {
    isStandaloneAyah = false;
    continuousPlay = true;
  }

  if (reciterId) {
    currentReciterId = normalizeReciterId(reciterId);
  } else {
    currentReciterId = normalizeReciterId(currentReciterId);
  }

  currentSurahNumber = surahNumber;
  currentAyahNumber = ayahNumber;
  lastKnownSurahNumber = surahNumber;
  lastKnownAyahNumber = ayahNumber;
  saveLastQuranPosition(surahNumber, ayahNumber).catch(() => {});
  isAudioLoading = true;
  if (!activePlayer) {
    isAudioPlaying = false;
  }
  notifyAudioListeners();

  const audioUrl = getAyahAudioUrl(getReciter(currentReciterId), surahNumber, ayahNumber);

  try {
    await ensureAudioModeConfigured();
    if (generation !== playbackGeneration) return;

    const audioMod = getAudioModule();
    if (!audioMod || !audioMod.createAudioPlayer) {
      console.warn('[quranService] expo-audio not available');
      isAudioLoading = false;
      notifyAudioListeners();
      return;
    }

    let player = activePlayer;
    if (player) {
      if (typeof player.replace !== 'function') {
        throw new Error('The active Quran audio player cannot replace its source.');
      }
      player.replace({ uri: audioUrl });
    } else {
      player = audioMod.createAudioPlayer(
        { uri: audioUrl },
        { keepAudioSessionActive: true, updateInterval: 250 }
      );
      activePlayer = player;
      mediaControlSubscription = player.addListener(
        'mediaControl',
        ({ action }: { action: 'previousTrack' | 'nextTrack' }) => {
          if (action === 'previousTrack') {
            void playPreviousAyah();
          } else {
            void playNextAyah();
          }
        }
      );
    }

    if (VolumeService.isAvailable()) {
      applyPlayerVolume(player, 1.0, isAudioMuted);
    } else {
      applyPlayerVolume(player, currentVolume, isAudioMuted);
    }

    try {
      if ('playbackRate' in player) {
        player.playbackRate = currentPlaybackRate;
      } else if (typeof player.setPlaybackRate === 'function') {
        player.setPlaybackRate(currentPlaybackRate);
      }
    } catch { }

    let didHandleFinish = false;
    playbackStatusSubscription = player.addListener('playbackStatusUpdate', async (status: any) => {
      if (!status || generation !== playbackGeneration || player !== activePlayer) return;

      if (
        typeof status.isPlaying === 'boolean' &&
        status.isPlaying !== isAudioPlaying &&
        (status.isPlaying || !isAudioLoading)
      ) {
        isAudioPlaying = status.isPlaying;
        if (status.isPlaying) {
          isAudioLoading = false;
        }
        notifyAudioListeners();
      }

      // Position audio courante
      const posSec = status.currentTime ?? (status.positionMillis !== undefined ? status.positionMillis / 1000 : undefined);
      if (posSec !== undefined) {
        currentAudioPositionMs = Math.round(posSec * 1000);
      }

      if (status.didJustFinish) {
        if (didHandleFinish) return;
        didHandleFinish = true;
        currentActiveWordIndex = null;
        currentAudioPositionMs = 0;
        // Ayah recitation ended
        const finishedSurahNumber = currentSurahNumber ?? surahNumber;
        const finishedAyahNumber = currentAyahNumber ?? ayahNumber;
        const meta = getSurahMeta(finishedSurahNumber);
        if (continuousPlay && meta && finishedAyahNumber < meta.ayahCount) {
          // Play next ayah in current surah
          await playAyah(finishedSurahNumber, finishedAyahNumber + 1, currentReciterId);
        } else if (continuousPlay && finishedSurahNumber < 114) {
          if (sleepTimerMode === 'end_of_surah') {
            setSleepTimer(null);
            await stopQuranAudio();
            return;
          }
          // Advance to next surah ayah 1
          await playAyah(finishedSurahNumber + 1, 1, currentReciterId);
        } else {
          // End of recitation
          await stopQuranAudio();
        }
      }
    });

    if (generation !== playbackGeneration || player !== activePlayer) return;
    if (typeof player.setActiveForLockScreen === 'function') {
      try {
        player.setActiveForLockScreen(
          true,
          await getQuranLockScreenMetadata(surahNumber, ayahNumber),
          getQuranLockScreenOptions()
        );
        lockScreenControlsActive = true;
      } catch (lockErr) {
        console.warn('[quranService] setActiveForLockScreen warning:', lockErr);
      }
    } else {
      console.warn('[quranService] Lock screen controls are unavailable on this audio player');
    }

    if (generation !== playbackGeneration || player !== activePlayer) return;
    player.play();
    isAudioPlaying = true;
    isAudioLoading = false;
    notifyAudioListeners();
  } catch (err) {
    if (generation !== playbackGeneration) return;
    console.error('[quranService] Failed to play ayah audio:', err);
    await stopQuranAudio();
  }
}

/**
 * Sets current surah and ayah without starting playback (for stopped/paused mode navigation)
 */
export function setCurrentAyah(surahNumber: number, ayahNumber: number, reciterId?: string) {
  disposeActivePlayer();
  if (reciterId) {
    currentReciterId = normalizeReciterId(reciterId);
  } else {
    currentReciterId = normalizeReciterId(currentReciterId);
  }
  currentSurahNumber = surahNumber;
  currentAyahNumber = ayahNumber;
  lastKnownSurahNumber = surahNumber;
  lastKnownAyahNumber = ayahNumber;
  saveLastQuranPosition(surahNumber, ayahNumber).catch(() => {});
  isAudioPlaying = false;
  isAudioLoading = false;
  notifyAudioListeners();
}

/**
 * Skip to next ayah (plays if currently playing, or updates current ayah if stopped)
 */
export async function playNextAyah() {
  if (!currentSurahNumber || !currentAyahNumber) return;
  const meta = getSurahMeta(currentSurahNumber);
  if (!meta) return;

  let nextSurah = currentSurahNumber;
  let nextAyah = currentAyahNumber + 1;

  if (currentAyahNumber < meta.ayahCount) {
    nextAyah = currentAyahNumber + 1;
  } else if (currentSurahNumber < 114) {
    nextSurah = currentSurahNumber + 1;
    nextAyah = 1;
  } else {
    return;
  }

  if (isAudioPlaying) {
    await playAyah(nextSurah, nextAyah, currentReciterId);
  } else {
    setCurrentAyah(nextSurah, nextAyah, currentReciterId);
  }
}

/**
 * Skip to previous ayah (plays if currently playing, or updates current ayah if stopped)
 */
export async function playPreviousAyah() {
  if (!currentSurahNumber || !currentAyahNumber) return;

  let prevSurah = currentSurahNumber;
  let prevAyah = currentAyahNumber - 1;

  if (currentAyahNumber > 1) {
    prevAyah = currentAyahNumber - 1;
  } else if (currentSurahNumber > 1) {
    prevSurah = currentSurahNumber - 1;
    const prevMeta = getSurahMeta(prevSurah);
    prevAyah = prevMeta ? prevMeta.ayahCount : 1;
  } else {
    return;
  }

  if (isAudioPlaying) {
    await playAyah(prevSurah, prevAyah, currentReciterId);
  } else {
    setCurrentAyah(prevSurah, prevAyah, currentReciterId);
  }
}

/**
 * Skip to next surah (verse 1)
 */
export async function playNextSurah() {
  if (!currentSurahNumber) return;
  if (currentSurahNumber < 114) {
    const nextSurah = currentSurahNumber + 1;
    if (isAudioPlaying) {
      await playAyah(nextSurah, 1, currentReciterId);
    } else {
      setCurrentAyah(nextSurah, 1, currentReciterId);
    }
  }
}

/**
 * Skip to previous surah (verse 1)
 */
export async function playPreviousSurah() {
  if (!currentSurahNumber) return;
  if (currentSurahNumber > 1) {
    const prevSurah = currentSurahNumber - 1;
    if (isAudioPlaying) {
      await playAyah(prevSurah, 1, currentReciterId);
    } else {
      setCurrentAyah(prevSurah, 1, currentReciterId);
    }
  }
}

/**
 * Saute au début d'un mot précis dans le verset en cours de récitation.
 */
export function seekToWord(wordNumber: number) {
  if (!currentSurahNumber || !currentAyahNumber || !activePlayer) return;
  const reciter = getReciter(currentReciterId);
  const startMs = getWordStartMs(currentSurahNumber, currentAyahNumber, wordNumber, reciter.folder);
  if (startMs !== null) {
    try {
      if (typeof activePlayer.seekTo === 'function') {
        activePlayer.seekTo(startMs / 1000);
      } else if (typeof activePlayer.setPositionAsync === 'function') {
        activePlayer.setPositionAsync(startMs);
      }
    } catch { }
  }
}

/**
 * Recommence la récitation au début de la sourate courante (Verset 1).
 */
export async function playStartOfSurah(surahNumber?: number) {
  const targetSurah = surahNumber || currentSurahNumber || lastKnownSurahNumber || 1;
  if (isAudioPlaying) {
    await playAyah(targetSurah, 1, currentReciterId);
  } else {
    setCurrentAyah(targetSurah, 1, currentReciterId);
  }
}

/**
 * Saute à la fin de la sourate courante (Dernier verset).
 */
export async function playEndOfSurah(surahNumber?: number) {
  const targetSurah = surahNumber || currentSurahNumber || lastKnownSurahNumber || 1;
  const meta = getSurahMeta(targetSurah);
  const lastAyah = meta ? meta.ayahCount : 1;
  if (isAudioPlaying) {
    await playAyah(targetSurah, lastAyah, currentReciterId);
  } else {
    setCurrentAyah(targetSurah, lastAyah, currentReciterId);
  }
}
