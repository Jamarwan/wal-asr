// Dynamic lazy loader for expo-audio with runtime guard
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

// Map of pre-bundled Adhan and notification sound assets
export const SOUND_ASSETS: Record<string, any> = {
  // Specific Fajr Adhans (avec formule sacrée du Tathwib « الصلاة خير من النوم »)
  fajr_makkah: require('../assets/audio/adhan_makkah.mp3'),
  fajr_madinah: require('../assets/audio/adhan_madina.mp3'),
  fajr_abdul_basit: require('../assets/audio/adhan_abdul_basit.mp3'),
  fajr_aqsa: require('../assets/audio/adhan_aqsa.mp3'),

  // General Adhans (Dhouhr, Asr, Maghrib, Icha)
  makkah: require('../assets/audio/adhan_makkah.mp3'),
  madinah: require('../assets/audio/adhan_madina.mp3'),
  quds: require('../assets/audio/adhan_aqsa.mp3'),
  abdul_basit: require('../assets/audio/adhan_abdul_basit.mp3'),
  minshawi: require('../assets/audio/adhan_minshawi.mp3'),
  egypt: require('../assets/audio/adhan_egypt.mp3'),
  yusuf_islam: require('../assets/audio/adhan_yusuf_islam.mp3'),
  short_takbeer: require('../assets/audio/adhan_hafiz_murad.mp3'),
  
  // System & Discrete Notifications
  system_default: require('../assets/audio/adhan_yusuf_islam.mp3'),
  beep: require('../assets/audio/adhan_madina.mp3'),
};

export interface SoundOptionItem {
  key: string;
  label: string;
  sub: string;
  category: 'fajr' | 'standard' | 'device' | 'custom';
  isFajrSpecial?: boolean;
}

export const SOUND_CATALOG: SoundOptionItem[] = [
  // 1. ADHANS SPÉCIFIQUES DU FAJR (avec le Tathwib)
  {
    key: 'fajr_makkah',
    label: 'Adhan du Fajr · La Mecque (Al-Haram)',
    sub: 'Avec formule sacrée du Tathwib : « الصلاة خير من النوم »',
    category: 'fajr',
    isFajrSpecial: true,
  },
  {
    key: 'fajr_madinah',
    label: 'Adhan du Fajr · Médine (An-Nabawi)',
    sub: 'Douceur matinale avec : « الصلاة خير من النوم »',
    category: 'fajr',
    isFajrSpecial: true,
  },
  {
    key: 'fajr_abdul_basit',
    label: 'Adhan du Fajr · Cheikh Abdul Basit',
    sub: 'Récitation légendaire égyptienne du matin',
    category: 'fajr',
    isFajrSpecial: true,
  },
  {
    key: 'fajr_aqsa',
    label: 'Adhan du Fajr · Mosquée Al-Aqsa (Al-Quds)',
    sub: 'Aube sur Al-Quds avec appel au réveil',
    category: 'fajr',
    isFajrSpecial: true,
  },

  // 2. ADHANS STANDARDS (Dhouhr, Asr, Maghrib, Icha)
  {
    key: 'makkah',
    label: 'Adhan de La Mecque (Al-Masjid Al-Haram)',
    sub: 'Voix majestueuse du Muadhin de La Mecque',
    category: 'standard',
  },
  {
    key: 'madinah',
    label: 'Adhan de Médine (Masjid An-Nabawi)',
    sub: 'Douceur et sérénité de Médine l\'Illuminée',
    category: 'standard',
  },
  {
    key: 'quds',
    label: 'Adhan d\'Al-Quds (Mosquée Al-Aqsa)',
    sub: 'Tonalité traditionnelle palestinienne',
    category: 'standard',
  },
  {
    key: 'abdul_basit',
    label: 'Adhan Cheikh Abdul Basit Abdus Samad',
    sub: 'Makam traditionnel d\'Égypte',
    category: 'standard',
  },
  {
    key: 'minshawi',
    label: 'Adhan Cheikh Mohamed Siddiq El-Minshawi',
    sub: 'Élévation spirituelle et recueillement',
    category: 'standard',
  },
  {
    key: 'short_takbeer',
    label: 'Takbeer Court (Allahu Akbar 2x)',
    sub: 'Annonce brève et discrète',
    category: 'standard',
  },

  // 3. NOTIFICATIONS DE L\'APPAREIL & SONS DISCRETS
  {
    key: 'system_default',
    label: 'Notification par défaut de l\'appareil',
    sub: 'Utilise la sonnerie système configurée sur votre téléphone',
    category: 'device',
  },
  {
    key: 'beep',
    label: 'Bip discret / Réunion',
    sub: 'Sonnerie courte idéale pour le travail et réunions',
    category: 'device',
  },
];

let activePlayer: any = null;
let currentPlayingKey: string | null = null;
const listeners = new Set<(playingKey: string | null) => void>();

function notifyListeners() {
  listeners.forEach((cb) => {
    try {
      cb(currentPlayingKey);
    } catch {}
  });
}

export function subscribeAudioState(callback: (playingKey: string | null) => void): () => void {
  listeners.add(callback);
  callback(currentPlayingKey);
  return () => {
    listeners.delete(callback);
  };
}

export function getCurrentlyPlayingKey(): string | null {
  return currentPlayingKey;
}

export async function stopAudioPreview() {
  if (activePlayer) {
    try {
      activePlayer.pause();
      activePlayer.remove();
    } catch {}
    activePlayer = null;
  }
  currentPlayingKey = null;
  notifyListeners();
}

export async function toggleAudioPreview(key: string, customUri?: string) {
  // If already playing this one, stop it
  if (currentPlayingKey === key) {
    await stopAudioPreview();
    return;
  }

  // Stop previous
  await stopAudioPreview();

  try {
    let source: any = null;
    if (key === 'custom' && customUri) {
      source = { uri: customUri };
    } else if (SOUND_ASSETS[key]) {
      source = SOUND_ASSETS[key];
    }

    if (!source) {
      console.warn('Source audio non trouvée pour', key);
      return;
    }

    const audioMod = getAudioModule();
    if (!audioMod || !audioMod.createAudioPlayer) {
      console.warn('Module expo-audio non disponible dans ce binaire');
      return;
    }

    const player = audioMod.createAudioPlayer(source);
    activePlayer = player;
    currentPlayingKey = key;
    notifyListeners();

    // Configure Android audio focus to prevent interruptions
    // (e.g. pulling down the notification bar stops the adhan)
    try {
      if (audioMod.setAudioModeAsync) {
        await audioMod.setAudioModeAsync({
          staysActiveInBackground: true,
          shouldDuckAndroid: false,
          playThroughEarpieceAndroid: false,
          interruptionModeAndroid: audioMod.INTERRUPTION_MODE_ANDROID_DO_NOT_MIX ?? 1,
          interruptionModeIOS: audioMod.INTERRUPTION_MODE_IOS_DO_NOT_MIX ?? 1,
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
        });
      }
    } catch (modeErr) {
      console.warn('setAudioModeAsync non supporté:', modeErr);
    }

    // Listen for completion
    player.addListener('playbackStatusUpdate', (status: any) => {
      if (status && status.didJustFinish) {
        stopAudioPreview();
      }
    });

    player.play();
  } catch (err) {
    console.warn('Erreur lecture audio:', err);
    await stopAudioPreview();
  }
}
