export type ZakatNisabStandard = 'gold' | 'silver';

export type ZakatCurrency =
  | 'EUR'
  | 'USD'
  | 'XOF'
  | 'XAF'
  | 'SAR'
  | 'AED'
  | 'QAR'
  | 'KWD'
  | 'BHD'
  | 'OMR'
  | 'JOD'
  | 'MAD'
  | 'DZD'
  | 'TND'
  | 'LYD'
  | 'EGP'
  | 'MRU'
  | 'GNF'
  | 'NGN'
  | 'GMD'
  | 'TRY'
  | 'IDR'
  | 'MYR'
  | 'PKR'
  | 'BDT'
  | 'INR'
  | 'GBP'
  | 'CAD'
  | 'CHF'
  | 'AUD';

export interface CurrencyConfig {
  code: ZakatCurrency;
  symbol: string;
  symbolAr?: string;
  nameFr: string;
  nameEn: string;
  nameAr: string;
  decimals: number;
}

export const ZAKAT_CURRENCIES: CurrencyConfig[] = [
  // Afrique de l'Ouest & Centrale
  { code: 'XOF', symbol: 'CFA', symbolAr: 'سيفا', nameFr: 'Franc CFA (UEMOA)', nameEn: 'CFA Franc (WAEMU)', nameAr: 'فرنك سيفا (XOF)', decimals: 0 },
  { code: 'XAF', symbol: 'FCFA', symbolAr: 'سيفا', nameFr: 'Franc CFA (CEMAC)', nameEn: 'CFA Franc (CEMAC)', nameAr: 'فرنك سيفا (XAF)', decimals: 0 },
  { code: 'GNF', symbol: 'FG', symbolAr: 'ف.غ', nameFr: 'Franc Guinéen (GNF)', nameEn: 'Guinean Franc (GNF)', nameAr: 'فرنك غيني (GNF)', decimals: 0 },
  { code: 'MRU', symbol: 'MRU', symbolAr: 'أ.م', nameFr: 'Ouguiya Mauritanienne (MRU)', nameEn: 'Mauritanian Ouguiya (MRU)', nameAr: 'أوقية موريتانية (MRU)', decimals: 2 },
  { code: 'NGN', symbol: '₦', symbolAr: '₦', nameFr: 'Naira Nigérian (NGN)', nameEn: 'Nigerian Naira (NGN)', nameAr: 'نايرا نيجيري (₦)', decimals: 2 },
  { code: 'GMD', symbol: 'D', symbolAr: 'دالاسي', nameFr: 'Dalasi Gambien (GMD)', nameEn: 'Gambian Dalasi (GMD)', nameAr: 'دالاسي غامبي (GMD)', decimals: 2 },

  // Maghreb & Égypte
  { code: 'MAD', symbol: 'DH', symbolAr: 'د.م', nameFr: 'Dirham Marocain (MAD)', nameEn: 'Moroccan Dirham (MAD)', nameAr: 'درهم مغربي (MAD)', decimals: 2 },
  { code: 'DZD', symbol: 'DA', symbolAr: 'د.ج', nameFr: 'Dinar Algérien (DZD)', nameEn: 'Algerian Dinar (DZD)', nameAr: 'دينار جزائري (DZD)', decimals: 2 },
  { code: 'TND', symbol: 'DT', symbolAr: 'د.ت', nameFr: 'Dinar Tunisien (TND)', nameEn: 'Tunisian Dinar (TND)', nameAr: 'دينار تونسي (TND)', decimals: 3 },
  { code: 'LYD', symbol: 'LD', symbolAr: 'د.ل', nameFr: 'Dinar Libyen (LYD)', nameEn: 'Libyan Dinar (LYD)', nameAr: 'دينار ليبي (LYD)', decimals: 3 },
  { code: 'EGP', symbol: 'EGP', symbolAr: 'ج.م', nameFr: 'Livre Égyptienne (EGP)', nameEn: 'Egyptian Pound (EGP)', nameAr: 'جنيه مصري (EGP)', decimals: 2 },

  // Moyen-Orient & Golfe
  { code: 'SAR', symbol: '﷼', symbolAr: 'ر.س', nameFr: 'Riyal Saoudien (SAR)', nameEn: 'Saudi Riyal (SAR)', nameAr: 'ريال سعودي (SAR)', decimals: 2 },
  { code: 'AED', symbol: 'د.إ', symbolAr: 'د.إ', nameFr: 'Dirham Émirati (AED)', nameEn: 'UAE Dirham (AED)', nameAr: 'درهم إماراتي (AED)', decimals: 2 },
  { code: 'QAR', symbol: 'ر.ق', symbolAr: 'ر.ق', nameFr: 'Riyal Qatari (QAR)', nameEn: 'Qatari Riyal (QAR)', nameAr: 'ريال قطري (QAR)', decimals: 2 },
  { code: 'KWD', symbol: 'د.ك', symbolAr: 'د.ك', nameFr: 'Dinar Koweïtien (KWD)', nameEn: 'Kuwaiti Dinar (KWD)', nameAr: 'دينار كويتي (KWD)', decimals: 3 },
  { code: 'BHD', symbol: '.د.ب', symbolAr: 'د.ب', nameFr: 'Dinar Bahreïni (BHD)', nameEn: 'Bahraini Dinar (BHD)', nameAr: 'دينار بحريني (BHD)', decimals: 3 },
  { code: 'OMR', symbol: 'ر.ع', symbolAr: 'ر.ع', nameFr: 'Riyal Omanais (OMR)', nameEn: 'Omani Rial (OMR)', nameAr: 'ريال عماني (OMR)', decimals: 3 },
  { code: 'JOD', symbol: 'د.أ', symbolAr: 'د.أ', nameFr: 'Dinar Jordanien (JOD)', nameEn: 'Jordanian Dinar (JOD)', nameAr: 'دينار أردني (JOD)', decimals: 3 },
  { code: 'TRY', symbol: '₺', symbolAr: '₺', nameFr: 'Livre Turque (TRY)', nameEn: 'Turkish Lira (TRY)', nameAr: 'ليرة تركية (TRY)', decimals: 2 },

  // Asie du Sud & Sud-Est
  { code: 'IDR', symbol: 'Rp', symbolAr: 'روبية', nameFr: 'Roupie Indonésienne (IDR)', nameEn: 'Indonesian Rupiah (IDR)', nameAr: 'روبية إندونيسية (IDR)', decimals: 0 },
  { code: 'MYR', symbol: 'RM', symbolAr: 'RM', nameFr: 'Ringgit Malaisien (MYR)', nameEn: 'Malaysian Ringgit (MYR)', nameAr: 'رينغيت ماليزي (MYR)', decimals: 2 },
  { code: 'PKR', symbol: '₨', symbolAr: '₨', nameFr: 'Roupie Pakistanaise (PKR)', nameEn: 'Pakistani Rupee (PKR)', nameAr: 'روبية باكستانية (₨)', decimals: 2 },
  { code: 'BDT', symbol: '৳', symbolAr: '৳', nameFr: 'Taka Bangladais (BDT)', nameEn: 'Bangladeshi Taka (BDT)', nameAr: 'تاكا بنغلاديشية (BDT)', decimals: 2 },
  { code: 'INR', symbol: '₹', symbolAr: '₹', nameFr: 'Roupie Indienne (INR)', nameEn: 'Indian Rupee (INR)', nameAr: 'روبية هندية (₹)', decimals: 2 },

  // Devises Internationales
  { code: 'EUR', symbol: '€', symbolAr: '€', nameFr: 'Euro (€)', nameEn: 'Euro (€)', nameAr: 'يورو (€)', decimals: 2 },
  { code: 'USD', symbol: '$', symbolAr: '$', nameFr: 'Dollar US ($)', nameEn: 'US Dollar ($)', nameAr: 'دولار أمريكي ($)', decimals: 2 },
  { code: 'GBP', symbol: '£', symbolAr: '£', nameFr: 'Livre Sterling (£)', nameEn: 'British Pound (£)', nameAr: 'جنيه إسترليني (£)', decimals: 2 },
  { code: 'CAD', symbol: '$', symbolAr: '$', nameFr: 'Dollar Canadien ($)', nameEn: 'Canadian Dollar ($)', nameAr: 'دولار كندي ($)', decimals: 2 },
  { code: 'CHF', symbol: 'CHF', symbolAr: 'فرنك', nameFr: 'Franc Suisse (CHF)', nameEn: 'Swiss Franc (CHF)', nameAr: 'فرنك سويسري (CHF)', decimals: 2 },
  { code: 'AUD', symbol: 'A$', symbolAr: 'A$', nameFr: 'Dollar Australien (AUD)', nameEn: 'Australian Dollar (AUD)', nameAr: 'دولار أسترالي (AUD)', decimals: 2 },
];

export interface ZakatInputs {
  currency: ZakatCurrency;
  nisabStandard: ZakatNisabStandard;
  isHawlComplete: boolean;
  hasValidInputs: boolean;
  customGoldPricePerGram24k?: number;
  customSilverPricePerGram?: number;
  // Or (grammes)
  gold24kGrams: number;
  gold22kGrams: number;
  gold21kGrams: number;
  gold18kGrams: number;
  // Argent métal (grammes)
  silverGrams: number;
  // Liquidités & Épargne (dans la devise choisie)
  cashInHand: number;
  bankSavings: number;
  recoverableDebts: number; // créances certaines
  // Affaires & Investissements (dans la devise choisie)
  businessInventory: number; // valeur du stock commercial destiné à la vente
  investments: number; // actions, crypto, fonds destinés au trading
  // Dettes immédiates à déduire (dans la devise choisie)
  immediateDebts: number;
}

export interface ZakatCalculationResult {
  currency: ZakatCurrency;
  nisabStandard: ZakatNisabStandard;
  goldPricePerGram24k: number;
  silverPricePerGram: number;
  // Détails Or & Argent
  totalGoldPureEquivalentGrams: number;
  goldValue: number;
  silverValue: number;
  totalPreciousMetalsValue: number;
  // Détails Liquidités & Affaires
  totalCashAndSavings: number;
  totalBusinessAndInvestments: number;
  totalGrossAssets: number;
  immediateDebts: number;
  netZakatableWealth: number;
  // Seuil du Nissâb & Statut
  nisabThreshold: number;
  isNisabReached: boolean;
  isHawlComplete: boolean;
  isEligibleForZakat: boolean;
  zakatRate: number; // 0.025 (2.5%)
  zakatDue: number;
  hasValidMetalRates: boolean;
  hasValidGoldPrice: boolean;
  hasValidSilverPrice: boolean;
  hasValidInputs: boolean;
}

export interface ZakatRatesState {
  goldPriceUsdPerOunce: number | null;
  silverPriceUsdPerOunce: number | null;
  exchangeRatesFromUsd: Record<string, number>;
  lastUpdatedTimestamp: number | null;
  isLoading: boolean;
  isLive: boolean;
  errorMessage: string | null;
}
