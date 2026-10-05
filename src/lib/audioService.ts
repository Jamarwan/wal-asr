import { Platform } from 'react-native';
import { AdhanPlayer } from './adhanPlayer';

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
  makkah: require('../assets/audio/adhan_makkah.mp3'),
  madinah: require('../assets/audio/adhan_madina.mp3'),
  quds: require('../assets/audio/adhan_aqsa.mp3'),
  abdul_basit: require('../assets/audio/adhan_abdul_basit.mp3'),
  minshawi: require('../assets/audio/adhan_minshawi.mp3'),
  egypt: require('../assets/audio/adhan_egypt.mp3'),
  yusuf_islam: require('../assets/audio/adhan_yusuf_islam.mp3'),
  short_takbeer: require('../assets/audio/adhan_hafiz_murad.mp3'),
  abdul_ghaffar: require('../assets/audio/adhan_abdul_ghaffar.mp3'),
  abdul_hakam: require('../assets/audio/adhan_abdul_hakam.mp3'),
  al_hussaini: require('../assets/audio/adhan_al_hussaini.mp3'),
  bakir_bash: require('../assets/audio/adhan_bakir_bash.mp3'),
  hafez: require('../assets/audio/adhan_hafez.mp3'),
  halab: require('../assets/audio/adhan_halab.mp3'),
  naghshbandi: require('../assets/audio/adhan_naghshbandi.mp3'),
  saber: require('../assets/audio/adhan_saber.mp3'),
  sharif_doman: require('../assets/audio/adhan_sharif_doman.mp3'),
  islam_sobhi: require('../assets/audio/adhan_islam_sobhi.mp3'),
  alafasy_tvquran: require('../assets/audio/adhan_alafasy_tvquran.mp3'),
  nasser_qatami: require('../assets/audio/adhan_nasser_qatami.mp3'),
  alafasy_duaa: require('../assets/audio/adhan_alafasy_duaa.mp3'),
  majid_hamthany: require('../assets/audio/adhan_majid_hamthany.mp3'),
  ghazi_asaadoun: require('../assets/audio/adhan_ghazi_asaadoun.mp3'),
  ibrahim_arkani: require('../assets/audio/adhan_ibrahim_arkani.mp3'),
  takbeer_ali_mulla: require('../assets/audio/adhan_takbeer_ali_mulla.mp3'),
  hamad_daghriry: require('../assets/audio/adhan_hamad_daghriry.mp3'),

  // Adhans dédiés au Fajr (avec « As-Salatu Khayrun Minan-Nawm »)
  fajr_makkah: require('../assets/audio/adhan_fajr_makkah.mp3'),
  fajr_madinah: require('../assets/audio/adhan_fajr_madina.mp3'),
  fajr_madina: require('../assets/audio/adhan_fajr_madina.mp3'),
  fajr_kuwait_0: require('../assets/audio/adhan_fajr_kuwait_0.mp3'),
  fajr_kuwait_1: require('../assets/audio/adhan_fajr_kuwait_1.mp3'),
  fajr_egypt: require('../assets/audio/adhan_fajr_egypt.mp3'),
  fajr_algerie: require('../assets/audio/adhan_fajr_algerie.mp3'),
  fajr_umm_al_quwain: require('../assets/audio/adhan_fajr_umm_al_quwain.mp3'),
  fajr_mansoor_zahrani: require('../assets/audio/adhan_fajr_mansoor_zahrani.mp3'),
  fajr_malek_hamd: require('../assets/audio/adhan_fajr_malek_hamd.mp3'),
  fajr_alafasy_duaa: require('../assets/audio/adhan_fajr_alafasy_duaa.mp3'),
  fajr_ahmed_darar: require('../assets/audio/adhan_fajr_ahmed_darar.mp3'),

  // Aliases pour rétrocompatibilité
  fajr_abdul_basit: require('../assets/audio/adhan_abdul_basit.mp3'),
  fajr_aqsa: require('../assets/audio/adhan_aqsa.mp3'),
};

export interface SoundOptionItem {
  key: string;
  label: string;
  sub: string;
  category: 'standard' | 'fajr' | 'device' | 'custom';
}

export const SOUND_CATALOG: SoundOptionItem[] = [
  // 17 RECITER VOICES
  {
    key: 'makkah',
    label: 'La Mecque (Al-Masjid Al-Haram)',
    sub: 'Voix majestueuse du Muadhin de La Mecque',
    category: 'standard',
  },
  {
    key: 'madinah',
    label: 'Médine (Masjid An-Nabawi)',
    sub: "Douceur et sérénité de Médine l'Illuminée",
    category: 'standard',
  },
  {
    key: 'quds',
    label: "Al-Quds (Mosquée Al-Aqsa)",
    sub: 'Tonalité traditionnelle palestinienne',
    category: 'standard',
  },
  {
    key: 'abdul_basit',
    label: 'Cheikh Abdul Basit Abdus Samad',
    sub: "Makam traditionnel d'Égypte",
    category: 'standard',
  },
  {
    key: 'minshawi',
    label: 'Cheikh Mohamed Siddiq El-Minshawi',
    sub: 'Élévation spirituelle et recueillement',
    category: 'standard',
  },
  {
    key: 'egypt',
    label: "Adhan d'Égypte (Le Caire)",
    sub: 'Style égyptien traditionnel du Caire',
    category: 'standard',
  },
  {
    key: 'yusuf_islam',
    label: 'Yusuf Islam (Cat Stevens)',
    sub: 'Voix douce et mélodieuse',
    category: 'standard',
  },
  {
    key: 'short_takbeer',
    label: 'Takbeer Court (Allahu Akbar 2x)',
    sub: 'Annonce brève et discrète',
    category: 'standard',
  },
  {
    key: 'abdul_ghaffar',
    label: 'Cheikh Abdul Ghaffar',
    sub: 'Récitation harmonieuse et puissante',
    category: 'standard',
  },
  {
    key: 'abdul_hakam',
    label: 'Cheikh Abdul Hakam',
    sub: 'Adhan traditionnel égyptien',
    category: 'standard',
  },
  {
    key: 'al_hussaini',
    label: 'Cheikh Al-Hussaini',
    sub: 'Tonalité chaleureuse et solennelle',
    category: 'standard',
  },
  {
    key: 'bakir_bash',
    label: 'Cheikh Bakir Bash',
    sub: 'Style ottoman raffiné',
    category: 'standard',
  },
  {
    key: 'hafez',
    label: 'Cheikh Hafez',
    sub: 'Appel solennel et vibrant',
    category: 'standard',
  },
  {
    key: 'halab',
    label: "Adhan d'Alep (Halab)",
    sub: 'Makam traditionnel de Syrie',
    category: 'standard',
  },
  {
    key: 'naghshbandi',
    label: 'Cheikh Sayed Al-Naqshbandi',
    sub: "Voix d'or légendaire",
    category: 'standard',
  },
  {
    key: 'saber',
    label: 'Adhan Saber',
    sub: 'Récitation claire et apaisante',
    category: 'standard',
  },
  {
    key: 'sharif_doman',
    label: 'Cheikh Sharif Doman',
    sub: 'Makam traditionnel levantin',
    category: 'standard',
  },
  {
    key: 'islam_sobhi',
    label: 'Islam Sobhi',
    sub: 'Voix contemporaine, douce et émouvante',
    category: 'standard',
  },
  {
    key: 'alafasy_tvquran',
    label: 'Mishary Alafasy (TVQuran)',
    sub: 'Récitation harmonieuse et mélodieuse',
    category: 'standard',
  },
  {
    key: 'nasser_qatami',
    label: 'Nasser Al-Qatami',
    sub: 'Tonalité puissante et solennelle de Riyad',
    category: 'standard',
  },
  {
    key: 'alafasy_duaa',
    label: 'Mishary Alafasy (avec Invocation)',
    sub: 'Adhan complet suivi du Duaa de l\'Adhan',
    category: 'standard',
  },
  {
    key: 'majid_hamthany',
    label: 'Majid Al-Hamthany',
    sub: 'Makam traditionnel yéménite/hijazi',
    category: 'standard',
  },
  {
    key: 'ghazi_asaadoun',
    label: 'Ghazi Asaadoun',
    sub: 'Voix posée et cadence classique',
    category: 'standard',
  },
  {
    key: 'ibrahim_arkani',
    label: 'Ibrahim Al-Arkani',
    sub: 'Appel vibrant au makam hijazi',
    category: 'standard',
  },
  {
    key: 'takbeer_ali_mulla',
    label: 'Takbeerat Al-Eid (Ali Mulla)',
    sub: 'Takbeers solennels de La Mecque (Cheikh Ali Mulla)',
    category: 'standard',
  },
  {
    key: 'hamad_daghriry',
    label: 'Hamad Daghriry (Masjid Al-Haram)',
    sub: 'Muadhin officiel de La Mecque',
    category: 'standard',
  },

  // ADHANS DÉDIÉS AU FAJR (avec « As-Salatu Khayrun Minan-Nawm »)
  {
    key: 'fajr_makkah',
    label: 'La Mecque · Al-Masjid Al-Haram (Fajr)',
    sub: 'Appel de l\'Aube avec « As-Salatu Khayrun Minan-Nawm »',
    category: 'fajr',
  },
  {
    key: 'fajr_madinah',
    label: 'Médine · Masjid An-Nabawi (Fajr)',
    sub: 'Douceur et sérénité de Médine l\'Illuminée à l\'Aube',
    category: 'fajr',
  },
  {
    key: 'fajr_kuwait_0',
    label: 'Koweït (Fajr · Voix 1)',
    sub: 'Makam koweïtien mélodieux de l\'Aube',
    category: 'fajr',
  },
  {
    key: 'fajr_kuwait_1',
    label: 'Koweït (Fajr · Voix 2)',
    sub: 'Tonalité solennelle et profonde du Koweït',
    category: 'fajr',
  },
  {
    key: 'fajr_egypt',
    label: 'Égypte · Le Caire (Fajr)',
    sub: 'Makam égyptien traditionnel de l\'Aube',
    category: 'fajr',
  },
  {
    key: 'fajr_algerie',
    label: 'Algérie (Fajr)',
    sub: 'Appel de l\'Aube au makam maghrébin traditionnel',
    category: 'fajr',
  },
  {
    key: 'fajr_umm_al_quwain',
    label: 'Umm Al-Quwain · Émirats (Fajr)',
    sub: 'Appel apaisant et spirituel des Émirats',
    category: 'fajr',
  },
  {
    key: 'fajr_mansoor_zahrani',
    label: 'Mansoor Az-Zahrani (Fajr)',
    sub: 'Appel solennel de l\'Aube avec « As-Salatu Khayrun Minan-Nawm »',
    category: 'fajr',
  },
  {
    key: 'fajr_malek_hamd',
    label: 'Malek Chibat Al-Hamd (Fajr)',
    sub: 'Appel doux et apaisant de l\'Aube',
    category: 'fajr',
  },
  {
    key: 'fajr_alafasy_duaa',
    label: 'Mishary Alafasy (Fajr + Invocation)',
    sub: 'Adhan de l\'Aube suivi de l\'invocation prophétique',
    category: 'fajr',
  },
  {
    key: 'fajr_ahmed_darar',
    label: 'Ahmed Darar (Fajr)',
    sub: 'Mélodie soudanaise / nubienne émouvante de l\'Aube',
    category: 'fajr',
  },

  // NOTIFICATION SYSTÈME DU TÉLÉPHONE
  {
    key: 'system_default',
    label: 'Sonnerie du téléphone (par défaut)',
    sub: 'Utilise la sonnerie de notification configurée sur votre appareil',
    category: 'device',
  },
];

let activePlayer: any = null;
let currentPlayingKey: string | null = null;
let pollTimer: any = null;
const listeners = new Set<(playingKey: string | null) => void>();

function notifyListeners() {
  listeners.forEach((cb) => {
    try {
      cb(currentPlayingKey);
    } catch {}
  });
}

function startPollingAdhanState() {
  stopPollingAdhanState();
  pollTimer = setInterval(async () => {
    if (Platform.OS === 'android' && AdhanPlayer.isSupported()) {
      const playing = await AdhanPlayer.isPlaying();
      if (!playing) {
        stopPollingAdhanState();
        currentPlayingKey = null;
        notifyListeners();
      }
    }
  }, 500);
}

function stopPollingAdhanState() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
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
  stopPollingAdhanState();

  if (Platform.OS === 'android' && AdhanPlayer.isSupported()) {
    await AdhanPlayer.stop().catch(() => {});
  }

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

  // Android: use native AdhanPlayer on STREAM_ALARM (exact alarm volume)
  if (Platform.OS === 'android' && AdhanPlayer.isSupported()) {
    try {
      let ok = false;
      if (key === 'custom' && customUri) {
        ok = await AdhanPlayer.playUri(customUri, 'Aperçu Adhan');
      } else if (key !== 'system_default' && key !== 'beep') {
        ok = await AdhanPlayer.play(key, 'Aperçu Adhan');
      }

      if (ok) {
        currentPlayingKey = key;
        notifyListeners();
        startPollingAdhanState();
        return;
      }
    } catch (e) {
      console.warn('[audioService] AdhanPlayer preview error:', e);
    }
  }

  // Fallback: expo-audio (iOS or non-native environment)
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

    try {
      if (audioMod.setAudioModeAsync) {
        await audioMod.setAudioModeAsync({
          playsInSilentMode: true,
          interruptionMode: 'doNotMix',
          shouldPlayInBackground: true,
          shouldRouteThroughEarpiece: false,
          allowsRecording: false,
        });
      }
    } catch (modeErr) {
      console.warn('setAudioModeAsync non supporté:', modeErr);
    }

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
