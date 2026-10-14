import { useEffect, useState } from 'react';
import {
  getCurrentAudioStatus,
  pauseQuranAudio,
  playAyah,
  playNextAyah,
  playPreviousAyah,
  playNextSurah,
  playPreviousSurah,
  resumeQuranAudio,
  setAudioMuted,
  setCurrentAyah,
  setAudioVolume,
  setReciter,
  stopQuranAudio,
  subscribeQuranAudio,
  toggleAudioMute,
  togglePlayAyah,
  seekToWord,
  setPlaybackRate,
  setSleepTimer,
  playSingleAyah,
  togglePlaySingleAyah,
  playStartOfSurah,
  playEndOfSurah,
  getLastKnownPosition,
  saveLastQuranPosition,
  loadLastQuranPosition,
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
    playSingleAyah,
    togglePlaySingleAyah,
    setCurrentAyah,
    pauseQuranAudio,
    resumeQuranAudio,
    stopQuranAudio,
    playNextAyah,
    playPreviousAyah,
    playNextSurah,
    playPreviousSurah,
    setReciter,
    setAudioVolume,
    toggleAudioMute,
    setAudioMuted,
    seekToWord,
    setPlaybackRate,
    setSleepTimer,
    playStartOfSurah,
    playEndOfSurah,
    getLastKnownPosition,
    saveLastQuranPosition,
    loadLastQuranPosition,
  };
}
