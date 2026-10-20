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

  // Prix effectif : personnalisé si l'utilisateur l'a forcé, sinon le cours en temps réel
  const goldPricePerGram24k =
    inputs.customGoldPricePerGram24k !== undefined && inputs.customGoldPricePerGram24k > 0
      ? inputs.customGoldPricePerGram24k
      : autoPrices.goldPricePerGram24k;

  const silverPricePerGram =
    inputs.customSilverPricePerGram !== undefined && inputs.customSilverPricePerGram > 0
      ? inputs.customSilverPricePerGram
      : autoPrices.silverPricePerGram;

  // 1. Conversion de tous les carats d'or en équivalent or pur (24K)
  const g24 = Math.max(0, inputs.gold24kGrams || 0);
  const g22 = Math.max(0, inputs.gold22kGrams || 0);
  const g21 = Math.max(0, inputs.gold21kGrams || 0);
  const g18 = Math.max(0, inputs.gold18kGrams || 0);

  const totalGoldPureEquivalentGrams =
    g24 * SHARIA_CONSTANTS.KARAT_PURITY.k24 +
    g22 * SHARIA_CONSTANTS.KARAT_PURITY.k22 +
    g21 * SHARIA_CONSTANTS.KARAT_PURITY.k21 +
    g18 * SHARIA_CONSTANTS.KARAT_PURITY.k18;

  const goldValue = totalGoldPureEquivalentGrams * goldPricePerGram24k;

  // 2. Évaluation de l'argent métal
  const silverGrams = Math.max(0, inputs.silverGrams || 0);
  const silverValue = silverGrams * silverPricePerGram;

  const totalPreciousMetalsValue = goldValue + silverValue;

  // 3. Évaluation des liquidités & de l'épargne
  const cashInHand = Math.max(0, inputs.cashInHand || 0);
  const bankSavings = Math.max(0, inputs.bankSavings || 0);
  const recoverableDebts = Math.max(0, inputs.recoverableDebts || 0);
  const totalCashAndSavings = cashInHand + bankSavings + recoverableDebts;

  // 4. Évaluation des biens commerciaux & investissements
  const businessInventory = Math.max(0, inputs.businessInventory || 0);
  const investments = Math.max(0, inputs.investments || 0);
  const totalBusinessAndInvestments = businessInventory + investments;

  // 5. Total brut et déduction des dettes échues
  const totalGrossAssets = totalPreciousMetalsValue + totalCashAndSavings + totalBusinessAndInvestments;
  const immediateDebts = Math.max(0, inputs.immediateDebts || 0);
  const netZakatableWealth = Math.max(0, totalGrossAssets - immediateDebts);

  const hasValidMetalRates =
    (inputs.customGoldPricePerGram24k !== undefined && inputs.customGoldPricePerGram24k > 0) ||
    autoPrices.hasValidRates;

  // 6. Calcul du seuil de Nissâb (uniquement si les cours sont réels ou saisis manuellement)
  const nisabThreshold = !hasValidMetalRates
    ? 0
    : inputs.nisabStandard === 'silver'
      ? SHARIA_CONSTANTS.NISAB_SILVER_GRAMS * silverPricePerGram
      : SHARIA_CONSTANTS.NISAB_GOLD_GRAMS * goldPricePerGram24k;

  // 7. Éligibilité et montant de la Zakat
  const isEligibleForZakat = hasValidMetalRates && netZakatableWealth >= nisabThreshold && netZakatableWealth > 0;
  const zakatDue = isEligibleForZakat ? netZakatableWealth * SHARIA_CONSTANTS.ZAKAT_RATE : 0;

  return {
    currency: inputs.currency,
    nisabStandard: inputs.nisabStandard,
    goldPricePerGram24k,
    silverPricePerGram,
    totalGoldPureEquivalentGrams: Math.round(totalGoldPureEquivalentGrams * 100) / 100,
    goldValue: Math.round(goldValue * 100) / 100,
    silverValue: Math.round(silverValue * 100) / 100,
    totalPreciousMetalsValue: Math.round(totalPreciousMetalsValue * 100) / 100,
    totalCashAndSavings: Math.round(totalCashAndSavings * 100) / 100,
    totalBusinessAndInvestments: Math.round(totalBusinessAndInvestments * 100) / 100,
    totalGrossAssets: Math.round(totalGrossAssets * 100) / 100,
    immediateDebts: Math.round(immediateDebts * 100) / 100,
    netZakatableWealth: Math.round(netZakatableWealth * 100) / 100,
    nisabThreshold: Math.round(nisabThreshold * 100) / 100,
    isEligibleForZakat,
    zakatRate: SHARIA_CONSTANTS.ZAKAT_RATE,
    zakatDue: Math.round(zakatDue * 100) / 100,
    hasValidMetalRates,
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

