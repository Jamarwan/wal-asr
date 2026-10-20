import AsyncStorage from '@react-native-async-storage/async-storage';
import { ZakatCurrency, ZakatRatesState } from './types';

const STORAGE_KEY = '@walasr_zakat_rates_v1';
export const TROY_OUNCE_TO_GRAMS = 31.1034768;

// État initial vide : aucun cours approximatif n'est inventé par respect pour le caractère sacré de la Zakat
const EMPTY_RATES_STATE: ZakatRatesState = {
  goldPriceUsdPerOunce: null,
  silverPriceUsdPerOunce: null,
  exchangeRatesFromUsd: {},
  lastUpdatedTimestamp: null,
  isLoading: false,
  isLive: false,
  errorMessage: null,
};

let currentRatesState: ZakatRatesState = { ...EMPTY_RATES_STATE };
const listeners = new Set<(state: ZakatRatesState) => void>();

function notifyListeners() {
  listeners.forEach((listener) => {
    try {
      listener({ ...currentRatesState });
    } catch {}
  });
}

/**
 * Charge le cache persistant au démarrage
 */
export async function loadCachedRates(): Promise<ZakatRatesState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.goldPriceUsdPerOunce && parsed?.exchangeRatesFromUsd) {
        currentRatesState = {
          ...parsed,
          isLoading: false,
          isLive: false,
          errorMessage: null,
        };
        notifyListeners();
        return currentRatesState;
      }
    }
  } catch (err) {
    console.warn('[zakatRatesService] Error loading cached rates:', err);
  }
  return currentRatesState;
}

// Initialisation immédiate du cache local
loadCachedRates().catch(() => {});

/**
 * Récupère en temps réel les cours mondiaux de l'or, de l'argent et des devises
 */
export async function fetchLiveZakatRates(): Promise<ZakatRatesState> {
  currentRatesState.isLoading = true;
  currentRatesState.errorMessage = null;
  notifyListeners();

  try {
    // 1. Récupération parallèle des métaux et devises
    const [goldRes, silverRes, fxRes] = await Promise.all([
      fetch('https://api.gold-api.com/price/XAU', { headers: { 'User-Agent': 'WalAsrApp/1.0' } }),
      fetch('https://api.gold-api.com/price/XAG', { headers: { 'User-Agent': 'WalAsrApp/1.0' } }),
      fetch('https://open.er-api.com/v6/latest/USD', { headers: { 'User-Agent': 'WalAsrApp/1.0' } }),
    ]);

    if (!goldRes.ok || !silverRes.ok || !fxRes.ok) {
      throw new Error(`API response error: gold=${goldRes.status}, silver=${silverRes.status}, fx=${fxRes.status}`);
    }

    const goldData = await goldRes.json();
    const silverData = await silverRes.json();
    const fxData = await fxRes.json();

    const goldUsd = Number(goldData?.price);
    const silverUsd = Number(silverData?.price);
    const ratesMap = fxData?.rates || {};

    if (!goldUsd || !silverUsd || !ratesMap.EUR) {
      throw new Error('Incomplete data received from real-time endpoints');
    }

    currentRatesState = {
      goldPriceUsdPerOunce: goldUsd,
      silverPriceUsdPerOunce: silverUsd,
      exchangeRatesFromUsd: {
        ...currentRatesState.exchangeRatesFromUsd,
        ...ratesMap,
      },
      lastUpdatedTimestamp: Date.now(),
      isLoading: false,
      isLive: true,
      errorMessage: null,
    };

    // Sauvegarde dans le stockage local persistant
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(currentRatesState));
    notifyListeners();
    return currentRatesState;
  } catch (err: any) {
    console.warn('[zakatRatesService] Live fetch failed, using cached/fallback:', err);
    currentRatesState.isLoading = false;
    currentRatesState.isLive = false;
    currentRatesState.errorMessage = err?.message || 'Erreur réseau';
    notifyListeners();
    return currentRatesState;
  }
}

/**
 * Calcule le prix du gramme d'or 24k et du gramme d'argent dans la devise demandée
 */
export function getCalculatedPricesForCurrency(
  currency: ZakatCurrency,
  state: ZakatRatesState = currentRatesState
): { goldPricePerGram24k: number; silverPricePerGram: number; hasValidRates: boolean } {
  const fxRate = state.exchangeRatesFromUsd[currency];

  if (
    state.goldPriceUsdPerOunce == null ||
    state.silverPriceUsdPerOunce == null ||
    fxRate == null ||
    state.goldPriceUsdPerOunce <= 0 ||
    state.silverPriceUsdPerOunce <= 0 ||
    fxRate <= 0
  ) {
    return {
      goldPricePerGram24k: 0,
      silverPricePerGram: 0,
      hasValidRates: false,
    };
  }

  const goldPerGramUsd = state.goldPriceUsdPerOunce / TROY_OUNCE_TO_GRAMS;
  const silverPerGramUsd = state.silverPriceUsdPerOunce / TROY_OUNCE_TO_GRAMS;

  const goldPrice = Math.round(goldPerGramUsd * fxRate * 100) / 100;
  const silverPrice = Math.round(silverPerGramUsd * fxRate * 100) / 100;

  return {
    goldPricePerGram24k: Math.max(0, goldPrice),
    silverPricePerGram: Math.max(0, silverPrice),
    hasValidRates: true,
  };
}

/**
 * Souscription aux mises à jour des cours en direct
 */
export function subscribeZakatRates(callback: (state: ZakatRatesState) => void): () => void {
  listeners.add(callback);
  callback({ ...currentRatesState });
  return () => {
    listeners.delete(callback);
  };
}

export function getCurrentRatesState(): ZakatRatesState {
  return { ...currentRatesState };
}
