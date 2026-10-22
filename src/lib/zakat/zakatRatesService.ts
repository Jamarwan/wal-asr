import AsyncStorage from '@react-native-async-storage/async-storage';
import { ZAKAT_CURRENCIES, ZakatCurrency, ZakatRatesState } from './types';

const STORAGE_KEY = '@walasr_zakat_rates_v1';
const MAX_RATE_AGE_MS = 72 * 60 * 60 * 1000;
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
let liveRatesRequest: Promise<ZakatRatesState> | null = null;
let successfulLiveFetches = 0;

function copyRatesState(state: ZakatRatesState): ZakatRatesState {
  return { ...state, exchangeRatesFromUsd: { ...state.exchangeRatesFromUsd } };
}

function isPositiveFinite(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value > 0 &&
    value <= Number.MAX_SAFE_INTEGER
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidCachedRates(value: unknown): value is ZakatRatesState {
  if (!isRecord(value) || !isRecord(value.exchangeRatesFromUsd)) return false;
  if (!isPositiveFinite(value.goldPriceUsdPerOunce) || !isPositiveFinite(value.silverPriceUsdPerOunce)) {
    return false;
  }

  const timestamp = value.lastUpdatedTimestamp;
  if (
    typeof timestamp !== 'number' ||
    !Number.isFinite(timestamp) ||
    timestamp <= 0 ||
    timestamp > Date.now() + 5 * 60 * 1000 ||
    Date.now() - timestamp > MAX_RATE_AGE_MS
  ) {
    return false;
  }

  return (
    isPositiveFinite(value.exchangeRatesFromUsd.USD) &&
    isPositiveFinite(value.exchangeRatesFromUsd.EUR) &&
    Object.entries(value.exchangeRatesFromUsd).every(
      ([currency, rate]) =>
        ZAKAT_CURRENCIES.some((config) => config.code === currency) && isPositiveFinite(rate)
    )
  );
}

function getRatesSnapshot(): ZakatRatesState {
  return copyRatesState(currentRatesState);
}

function notifyListeners() {
  listeners.forEach((listener) => {
    try {
      listener(getRatesSnapshot());
    } catch (error) {
      console.warn('[zakatRatesService] A rates listener failed:', error);
    }
  });
}

/**
 * Charge le cache persistant au démarrage
 */
export async function loadCachedRates(): Promise<ZakatRatesState> {
  const liveFetchVersion = successfulLiveFetches;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (
        liveFetchVersion === successfulLiveFetches &&
        !currentRatesState.isLive &&
        isValidCachedRates(parsed) &&
        parsed.lastUpdatedTimestamp !== null &&
        (!currentRatesState.lastUpdatedTimestamp ||
          parsed.lastUpdatedTimestamp > currentRatesState.lastUpdatedTimestamp)
      ) {
        currentRatesState = {
          ...parsed,
          exchangeRatesFromUsd: { ...parsed.exchangeRatesFromUsd },
          isLoading: false,
          isLive: false,
          errorMessage: null,
        };
        notifyListeners();
        return getRatesSnapshot();
      }
    }
  } catch (err) {
    console.warn('[zakatRatesService] Error loading cached rates:', err);
  }
  return getRatesSnapshot();
}

// Initialisation immédiate du cache local
void loadCachedRates();

/**
 * Récupère en temps réel les cours mondiaux de l'or, de l'argent et des devises
 */
export function fetchLiveZakatRates(): Promise<ZakatRatesState> {
  if (liveRatesRequest) return liveRatesRequest;
  liveRatesRequest = fetchLiveZakatRatesOnce().finally(() => {
    liveRatesRequest = null;
  });
  return liveRatesRequest;
}

async function fetchLiveZakatRatesOnce(): Promise<ZakatRatesState> {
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

    const [goldData, silverData, fxData]: unknown[] = await Promise.all([
      goldRes.json(),
      silverRes.json(),
      fxRes.json(),
    ]);

    if (!isRecord(goldData) || !isRecord(silverData) || !isRecord(fxData)) {
      throw new Error('Incomplete data received from real-time endpoints');
    }

    const goldUsd = Number(goldData.price);
    const silverUsd = Number(silverData.price);
    const sourceRates = fxData.rates;
    const exchangeRatesFromUsd: Record<string, number> = {};
    if (isRecord(sourceRates)) {
      for (const currency of ZAKAT_CURRENCIES) {
        const rate = sourceRates[currency.code];
        if (isPositiveFinite(rate)) exchangeRatesFromUsd[currency.code] = rate;
      }
    }

    const fxTimestamp = Number(fxData.time_last_update_unix) * 1000;
    const goldTimestamp = Date.parse(String(goldData.updatedAt ?? ''));
    const silverTimestamp = Date.parse(String(silverData.updatedAt ?? ''));
    const now = Date.now();
    const timestamps = [goldTimestamp, silverTimestamp, fxTimestamp];
    if (
      !isPositiveFinite(goldUsd) ||
      !isPositiveFinite(silverUsd) ||
      fxData.result !== 'success' ||
      fxData.base_code !== 'USD' ||
      !isPositiveFinite(exchangeRatesFromUsd.EUR) ||
      !timestamps.every(
        (timestamp) =>
          Number.isFinite(timestamp) &&
          timestamp > 0 &&
          timestamp <= now + 5 * 60 * 1000 &&
          now - timestamp <= MAX_RATE_AGE_MS
      )
    ) {
      throw new Error('Incomplete, invalid, or stale market data received');
    }

    currentRatesState = {
      goldPriceUsdPerOunce: goldUsd,
      silverPriceUsdPerOunce: silverUsd,
      exchangeRatesFromUsd,
      lastUpdatedTimestamp: Math.min(...timestamps),
      isLoading: false,
      isLive: true,
      errorMessage: null,
    };
    successfulLiveFetches += 1;
    notifyListeners();

    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(currentRatesState));
    } catch (error) {
      console.warn('[zakatRatesService] Unable to persist fresh rates:', error);
    }
    return getRatesSnapshot();
  } catch (error) {
    console.warn('[zakatRatesService] Live fetch failed; retaining any valid cached rates:', error);
    currentRatesState.isLoading = false;
    currentRatesState.isLive = false;
    currentRatesState.errorMessage = error instanceof Error ? error.message : String(error);
    notifyListeners();
    return getRatesSnapshot();
  }
}

/**
 * Calcule le prix du gramme d'or 24k et du gramme d'argent dans la devise demandée
 */
export function getCalculatedPricesForCurrency(
  currency: ZakatCurrency,
  state: ZakatRatesState = currentRatesState
): {
  goldPricePerGram24k: number;
  silverPricePerGram: number;
  hasValidRates: boolean;
  hasValidGoldPrice: boolean;
  hasValidSilverPrice: boolean;
} {
  const fxRate = state.exchangeRatesFromUsd[currency];

  const hasValidFxRate = isPositiveFinite(fxRate);
  const goldPrice = hasValidFxRate && isPositiveFinite(state.goldPriceUsdPerOunce)
    ? (state.goldPriceUsdPerOunce / TROY_OUNCE_TO_GRAMS) * fxRate
    : 0;
  const silverPrice = hasValidFxRate && isPositiveFinite(state.silverPriceUsdPerOunce)
    ? (state.silverPriceUsdPerOunce / TROY_OUNCE_TO_GRAMS) * fxRate
    : 0;
  const hasValidGoldPrice = isPositiveFinite(goldPrice);
  const hasValidSilverPrice = isPositiveFinite(silverPrice);

  return {
    goldPricePerGram24k: hasValidGoldPrice ? goldPrice : 0,
    silverPricePerGram: hasValidSilverPrice ? silverPrice : 0,
    hasValidRates: hasValidGoldPrice && hasValidSilverPrice,
    hasValidGoldPrice,
    hasValidSilverPrice,
  };
}

/**
 * Souscription aux mises à jour des cours en direct
 */
export function subscribeZakatRates(callback: (state: ZakatRatesState) => void): () => void {
  listeners.add(callback);
  try {
    callback(getRatesSnapshot());
  } catch (error) {
    console.warn('[zakatRatesService] A rates listener failed during subscription:', error);
  }
  return () => {
    listeners.delete(callback);
  };
}

export function getCurrentRatesState(): ZakatRatesState {
  return getRatesSnapshot();
}
