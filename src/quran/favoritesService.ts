import AsyncStorage from '@react-native-async-storage/async-storage';

export interface QuranBookmark {
  id: string; // `${surahNumber}:${ayahNumber}`
  surahNumber: number;
  ayahNumber: number;
  surahName: string;
  surahNameAr: string;
  arabicText: string;
  translationFr: string;
  translationEn: string;
  addedAt: number;
}

const FAVORITES_STORAGE_KEY = '@wal_asr_quran_favorites_v1';
let inMemoryFavorites: QuranBookmark[] = [];
let isLoaded = false;
const listeners = new Set<(favs: QuranBookmark[]) => void>();

function notify() {
  const copy = [...inMemoryFavorites];
  listeners.forEach((cb) => {
    try {
      cb(copy);
    } catch {}
  });
}

export function subscribeFavorites(callback: (favs: QuranBookmark[]) => void): () => void {
  listeners.add(callback);
  callback([...inMemoryFavorites]);
  return () => {
    listeners.delete(callback);
  };
}

export async function loadFavorites(): Promise<QuranBookmark[]> {
  try {
    const raw = await AsyncStorage.getItem(FAVORITES_STORAGE_KEY);
    if (raw) {
      inMemoryFavorites = JSON.parse(raw);
    } else {
      inMemoryFavorites = [];
    }
  } catch (err) {
    console.warn('[favoritesService] Failed to load favorites:', err);
    inMemoryFavorites = [];
  }
  isLoaded = true;
  notify();
  return inMemoryFavorites;
}

export function getFavorites(): QuranBookmark[] {
  if (!isLoaded) {
    loadFavorites();
  }
  return inMemoryFavorites;
}

export function isFavorite(surahNumber: number, ayahNumber: number): boolean {
  const id = `${surahNumber}:${ayahNumber}`;
  return inMemoryFavorites.some((f) => f.id === id);
}

export async function toggleFavorite(
  item: Omit<QuranBookmark, 'id' | 'addedAt'>
): Promise<boolean> {
  const id = `${item.surahNumber}:${item.ayahNumber}`;
  const existingIndex = inMemoryFavorites.findIndex((f) => f.id === id);

  if (existingIndex >= 0) {
    // Remove
    inMemoryFavorites = inMemoryFavorites.filter((f) => f.id !== id);
  } else {
    // Add to top
    const newBookmark: QuranBookmark = {
      ...item,
      id,
      addedAt: Date.now(),
    };
    inMemoryFavorites = [newBookmark, ...inMemoryFavorites];
  }

  notify();

  try {
    await AsyncStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify(inMemoryFavorites)
    );
  } catch (err) {
    console.warn('[favoritesService] Failed to save favorites:', err);
  }

  return existingIndex < 0; // true if added, false if removed
}

export async function removeFavorite(surahNumber: number, ayahNumber: number): Promise<void> {
  const id = `${surahNumber}:${ayahNumber}`;
  inMemoryFavorites = inMemoryFavorites.filter((f) => f.id !== id);
  notify();
  try {
    await AsyncStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify(inMemoryFavorites)
    );
  } catch (err) {
    console.warn('[favoritesService] Failed to remove favorite:', err);
  }
}

// Initial load
loadFavorites();
