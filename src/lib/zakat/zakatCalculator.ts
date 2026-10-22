import { ZakatCalculationResult, ZakatInputs } from './types';
import { getCalculatedPricesForCurrency, getCurrentRatesState } from './zakatRatesService';
import { toArabicDigits } from '../i18n/translations';

/**
 * Constantes canoniques de la Charia islamique
 */
export const SHARIA_CONSTANTS = {
  // Poids du Nissâb de l'Or en grammes d'or pur (24K)
  NISAB_GOLD_GRAMS: 85.0,
  // Poids du Nissâb de l'Argent en grammes d'argent pur
  NISAB_SILVER_GRAMS: 595.0,
  // Taux légal obligatoire de la Zakat al-Maal : 2,5% (1/40ᵉ) sur l'année lunaire (Hawl)
  ZAKAT_RATE: 0.025,
  // Facteurs de pureté des carats d'or
  KARAT_PURITY: {
    k24: 24 / 24, // 1.0000
    k22: 22 / 24, // 0.9167
    k21: 21 / 24, // 0.8750
    k18: 18 / 24, // 0.7500
  },
};

/**
 * Calcule l'intégralité du bilan de la Zakat selon les préceptes du Fiqh
 */
export function calculateZakat(inputs: ZakatInputs): ZakatCalculationResult {
  const ratesState = getCurrentRatesState();
  const autoPrices = getCalculatedPricesForCurrency(inputs.currency, ratesState);
  const isValidPrice = (value: number | undefined): value is number =>
    value !== undefined &&
    Number.isFinite(value) &&
    value > 0 &&
    value <= Number.MAX_SAFE_INTEGER;

  // Prix effectif : personnalisé si l'utilisateur l'a forcé, sinon le cours en temps réel
  const goldPricePerGram24k =
    isValidPrice(inputs.customGoldPricePerGram24k)
      ? inputs.customGoldPricePerGram24k
      : autoPrices.goldPricePerGram24k;

  const silverPricePerGram =
    isValidPrice(inputs.customSilverPricePerGram)
      ? inputs.customSilverPricePerGram
      : autoPrices.silverPricePerGram;

  const hasValidGoldPrice = isValidPrice(inputs.customGoldPricePerGram24k)
    ? true
    : autoPrices.hasValidGoldPrice;
  const hasValidSilverPrice = isValidPrice(inputs.customSilverPricePerGram)
    ? true
    : autoPrices.hasValidSilverPrice;
  const hasValidNisabPrice =
    inputs.nisabStandard === 'gold' ? hasValidGoldPrice : hasValidSilverPrice;
  const validInputAmount = (value: number): boolean =>
    Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER;
  const hasValidInputValues =
    inputs.hasValidInputs &&
    [
      inputs.gold24kGrams,
      inputs.gold22kGrams,
      inputs.gold21kGrams,
      inputs.gold18kGrams,
      inputs.silverGrams,
      inputs.cashInHand,
      inputs.bankSavings,
      inputs.recoverableDebts,
      inputs.businessInventory,
      inputs.investments,
      inputs.immediateDebts,
    ].every(validInputAmount);
  const amountOrZero = (value: number): number => (validInputAmount(value) ? value : 0);

  // 1. Conversion de tous les carats d'or en équivalent or pur (24K)
  const g24 = amountOrZero(inputs.gold24kGrams);
  const g22 = amountOrZero(inputs.gold22kGrams);
  const g21 = amountOrZero(inputs.gold21kGrams);
  const g18 = amountOrZero(inputs.gold18kGrams);

  const totalGoldPureEquivalentGrams =
    g24 * SHARIA_CONSTANTS.KARAT_PURITY.k24 +
    g22 * SHARIA_CONSTANTS.KARAT_PURITY.k22 +
    g21 * SHARIA_CONSTANTS.KARAT_PURITY.k21 +
    g18 * SHARIA_CONSTANTS.KARAT_PURITY.k18;

  const goldValue = totalGoldPureEquivalentGrams * goldPricePerGram24k;

  // 2. Évaluation de l'argent métal
  const silverGrams = amountOrZero(inputs.silverGrams);
  const silverValue = silverGrams * silverPricePerGram;

  const totalPreciousMetalsValue = goldValue + silverValue;

  // 3. Évaluation des liquidités & de l'épargne
  const cashInHand = amountOrZero(inputs.cashInHand);
  const bankSavings = amountOrZero(inputs.bankSavings);
  const recoverableDebts = amountOrZero(inputs.recoverableDebts);
  const totalCashAndSavings = cashInHand + bankSavings + recoverableDebts;

  // 4. Évaluation des biens commerciaux & investissements
  const businessInventory = amountOrZero(inputs.businessInventory);
  const investments = amountOrZero(inputs.investments);
  const totalBusinessAndInvestments = businessInventory + investments;

  // 5. Total brut et déduction des dettes échues
  const totalGrossAssets = totalPreciousMetalsValue + totalCashAndSavings + totalBusinessAndInvestments;
  const immediateDebts = amountOrZero(inputs.immediateDebts);
  const netZakatableWealth = Math.max(0, totalGrossAssets - immediateDebts);

  // 6. Calcul du seuil de Nissâb (uniquement si les cours sont réels ou saisis manuellement)
  const nisabThreshold = !hasValidNisabPrice
    ? 0
    : inputs.nisabStandard === 'silver'
      ? SHARIA_CONSTANTS.NISAB_SILVER_GRAMS * silverPricePerGram
      : SHARIA_CONSTANTS.NISAB_GOLD_GRAMS * goldPricePerGram24k;
  const hasValidMetalRates =
    hasValidNisabPrice &&
    (totalGoldPureEquivalentGrams === 0 || hasValidGoldPrice) &&
    (silverGrams === 0 || hasValidSilverPrice) &&
    Number.isFinite(nisabThreshold) &&
    nisabThreshold > 0 &&
    nisabThreshold <= Number.MAX_SAFE_INTEGER;
  const hasValidInputs =
    hasValidInputValues &&
    [
      totalGoldPureEquivalentGrams,
      goldValue,
      silverValue,
      totalPreciousMetalsValue,
      totalCashAndSavings,
      totalBusinessAndInvestments,
      totalGrossAssets,
      netZakatableWealth,
    ].every(
      (value) =>
        Number.isFinite(value) &&
        value >= 0 &&
        value <= Number.MAX_SAFE_INTEGER
    );
  const roundSafe = (value: number): number =>
    Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER
      ? Math.round(value * 100) / 100
      : 0;

  // 7. Éligibilité et montant de la Zakat
  const isNisabReached = hasValidMetalRates && netZakatableWealth >= nisabThreshold && netZakatableWealth > 0;
  const isEligibleForZakat = hasValidInputs && isNisabReached && inputs.isHawlComplete;
  const zakatDue = isEligibleForZakat ? netZakatableWealth * SHARIA_CONSTANTS.ZAKAT_RATE : 0;

  return {
    currency: inputs.currency,
    nisabStandard: inputs.nisabStandard,
    goldPricePerGram24k,
    silverPricePerGram,
    totalGoldPureEquivalentGrams: roundSafe(totalGoldPureEquivalentGrams),
    goldValue: roundSafe(goldValue),
    silverValue: roundSafe(silverValue),
    totalPreciousMetalsValue: roundSafe(totalPreciousMetalsValue),
    totalCashAndSavings: roundSafe(totalCashAndSavings),
    totalBusinessAndInvestments: roundSafe(totalBusinessAndInvestments),
    totalGrossAssets: roundSafe(totalGrossAssets),
    immediateDebts: roundSafe(immediateDebts),
    netZakatableWealth: roundSafe(netZakatableWealth),
    nisabThreshold: hasValidMetalRates ? roundSafe(nisabThreshold) : 0,
    isNisabReached,
    isHawlComplete: inputs.isHawlComplete,
    isEligibleForZakat,
    zakatRate: SHARIA_CONSTANTS.ZAKAT_RATE,
    zakatDue: roundSafe(zakatDue),
    hasValidMetalRates,
    hasValidGoldPrice,
    hasValidSilverPrice,
    hasValidInputs,
  };
}

/**
 * Formatage élégant avec symbole monétaire et support de la numération arabe
 */
export function formatCurrencyAmount(
  amount: number,
  currencyCode: string,
  decimals: number = 2,
  isRTL: boolean = false
): string {
  const parts = amount.toFixed(decimals).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, isRTL ? ' ' : ' ');
  const standard = parts.join(decimals > 0 ? (isRTL ? '٫' : '.') : '');
  return isRTL ? toArabicDigits(standard) : standard;
}
