import { useEffect, useState } from 'react';
import {
  getCurrentAudioStatus,
  pauseQuranAudio,
  playAyah,
  playNextAyah,
  playPreviousAyah,
  resumeQuranAudio,
  setReciter,
  stopQuranAudio,
  subscribeQuranAudio,
  togglePlayAyah,
} from './quranService';
import { QuranAudioStatus } from './types';

export function useQuranAudio() {
  const [status, setStatus] = useState<QuranAudioStatus>(getCurrentAudioStatus());

  useEffect(() => {
    const unsubscribe = subscribeQuranAudio((newStatus: QuranAudioStatus) => {
      setStatus(newStatus);
    });
    return unsubscribe;
  }, []);

  return {
    ...status,
    playAyah,
    togglePlayAyah,
    pauseQuranAudio,
    resumeQuranAudio,
    stopQuranAudio,
    playNextAyah,
    playPreviousAyah,
    setReciter,
  };
}
