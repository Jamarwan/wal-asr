import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Share,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { GoldBorderCard } from '../GoldBorderCard';
import { VerseShareModal } from '../quran/VerseShareModal';
import { useQuranAudio } from '../../quran/useQuranAudio';
import {
  ZakatCurrency,
  ZakatInputs,
  ZAKAT_CURRENCIES,
  ZakatNisabStandard,
} from '../../lib/zakat/types';
import {
  calculateZakat,
  formatCurrencyAmount,
} from '../../lib/zakat/zakatCalculator';
import {
  fetchLiveZakatRates,
  getCalculatedPricesForCurrency,
  subscribeZakatRates,
  getCurrentRatesState,
} from '../../lib/zakat/zakatRatesService';
import { parseZakatAmount } from '../../lib/zakat/parseZakatAmount';
import { toArabicDigits } from '../../lib/i18n/translations';

const ZAKAT_VERSE = {
  surahNumber: 2,
  ayahNumber: 43,
  arabicText: 'وَأَقِيمُوا۟ ٱلصَّلَوٰةَ وَءَاتُوا۟ ٱلزَّكَوٰةَ وَٱرْكَعُوا۟ مَعَ ٱلرَّٰكِعِينَ',
  translationFr: "Et accomplissez la Salat, et acquittez la Zakat, et inclinez-vous avec ceux qui s'inclinent.",
  translationEn: 'And establish prayer and give zakah and bow with those who bow [in worship and obedience].',
  reflectionAr: 'أمر قرآني جامع بإقام الصلاة الراتبة وإيتاء الزكاة المفروضة مع جماعة المصلين',
};

export interface ZakatViewProps {
  onClose: () => void;
  language?: 'fr' | 'en' | 'ar';
  onOpenQuranToAyah?: (surahNumber: number, ayahNumber: number) => void;
}

interface Props extends ZakatViewProps {
  visible: boolean;
}

export const ZakatView: React.FC<ZakatViewProps> = ({
  onClose,
  language = 'fr',
  onOpenQuranToAyah,
}) => {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const isRTL = language === 'ar';

  const [ratesState, setRatesState] = useState(getCurrentRatesState());
  const [selectedCurrency, setSelectedCurrency] = useState<ZakatCurrency>('EUR');
  const [nisabStandard, setNisabStandard] = useState<ZakatNisabStandard>('gold');
  const [isHawlComplete, setIsHawlComplete] = useState(false);
  const [isCustomPricesEnabled, setIsCustomPricesEnabled] = useState(false);
  const [verseShareModalVisible, setVerseShareModalVisible] = useState(false);

  // Audio Coranique pour le verset de la Zakat
  const quranAudio = useQuranAudio();
  const isVersePlaying =
    quranAudio.isPlaying &&
    quranAudio.surahNumber === ZAKAT_VERSE.surahNumber &&
    quranAudio.ayahNumber === ZAKAT_VERSE.ayahNumber;
  const isVerseLoading =
    quranAudio.isLoading &&
    quranAudio.surahNumber === ZAKAT_VERSE.surahNumber &&
    quranAudio.ayahNumber === ZAKAT_VERSE.ayahNumber;

  const handlePlayZakatVerse = () => {
    quranAudio.togglePlaySingleAyah(ZAKAT_VERSE.surahNumber, ZAKAT_VERSE.ayahNumber);
  };

  // Valeurs personnalisées de métaux forcées par l'utilisateur
  const [customGoldStr, setCustomGoldStr] = useState('');
  const [customSilverStr, setCustomSilverStr] = useState('');

  // Saisies utilisateur
  const [g24Str, setG24Str] = useState('');
  const [g22Str, setG22Str] = useState('');
  const [g21Str, setG21Str] = useState('');
  const [g18Str, setG18Str] = useState('');
  const [silverStr, setSilverStr] = useState('');

  const [cashStr, setCashStr] = useState('');
  const [savingsStr, setSavingsStr] = useState('');
  const [debtsReceivableStr, setDebtsReceivableStr] = useState('');

  const [inventoryStr, setInventoryStr] = useState('');
  const [investmentsStr, setInvestmentsStr] = useState('');

  const [debtsPayableStr, setDebtsPayableStr] = useState('');

  // Souscription aux cours en temps réel
  useEffect(() => {
    const unsub = subscribeZakatRates((newState) => {
      setRatesState(newState);
    });
    return unsub;
  }, []);

  // Rafraîchir les cours dès l'ouverture du composant
  useEffect(() => {
    void fetchLiveZakatRates();
  }, []);

  // Prix calculés selon la devise active
  const livePrices = useMemo(() => {
    return getCalculatedPricesForCurrency(selectedCurrency, ratesState);
  }, [selectedCurrency, ratesState]);

  const activeCurrencyConfig = useMemo(() => {
    return ZAKAT_CURRENCIES.find((c) => c.code === selectedCurrency) || ZAKAT_CURRENCIES[0];
  }, [selectedCurrency]);

  const activeSymbol = isRTL
    ? (activeCurrencyConfig.symbolAr || activeCurrencyConfig.symbol)
    : activeCurrencyConfig.symbol;

  // Calcul instantané du bilan de la Zakat
  const result = useMemo(() => {
    const amounts = {
      gold24kGrams: parseZakatAmount(g24Str, language),
      gold22kGrams: parseZakatAmount(g22Str, language),
      gold21kGrams: parseZakatAmount(g21Str, language),
      gold18kGrams: parseZakatAmount(g18Str, language),
      silverGrams: parseZakatAmount(silverStr, language),
      cashInHand: parseZakatAmount(cashStr, language),
      bankSavings: parseZakatAmount(savingsStr, language),
      recoverableDebts: parseZakatAmount(debtsReceivableStr, language),
      businessInventory: parseZakatAmount(inventoryStr, language),
      investments: parseZakatAmount(investmentsStr, language),
      immediateDebts: parseZakatAmount(debtsPayableStr, language),
    };
    const customGoldPrice = isCustomPricesEnabled && customGoldStr.trim()
      ? parseZakatAmount(customGoldStr, language)
      : undefined;
    const customSilverPrice = isCustomPricesEnabled && customSilverStr.trim()
      ? parseZakatAmount(customSilverStr, language)
      : undefined;
    const hasValidManualPrices =
      (customGoldPrice === undefined || (customGoldPrice !== null && customGoldPrice > 0)) &&
      (customSilverPrice === undefined || (customSilverPrice !== null && customSilverPrice > 0));

    const inputs: ZakatInputs = {
      currency: selectedCurrency,
      nisabStandard,
      isHawlComplete,
      hasValidInputs:
        Object.values(amounts).every((amount) => amount !== null) && hasValidManualPrices,
      customGoldPricePerGram24k: customGoldPrice ?? undefined,
      customSilverPricePerGram: customSilverPrice ?? undefined,
      gold24kGrams: amounts.gold24kGrams ?? 0,
      gold22kGrams: amounts.gold22kGrams ?? 0,
      gold21kGrams: amounts.gold21kGrams ?? 0,
      gold18kGrams: amounts.gold18kGrams ?? 0,
      silverGrams: amounts.silverGrams ?? 0,
      cashInHand: amounts.cashInHand ?? 0,
      bankSavings: amounts.bankSavings ?? 0,
      recoverableDebts: amounts.recoverableDebts ?? 0,
      businessInventory: amounts.businessInventory ?? 0,
      investments: amounts.investments ?? 0,
      immediateDebts: amounts.immediateDebts ?? 0,
    };

    return calculateZakat(inputs);
  }, [
    selectedCurrency,
    nisabStandard,
    isHawlComplete,
    isCustomPricesEnabled,
    customGoldStr,
    customSilverStr,
    g24Str,
    g22Str,
    g21Str,
    g18Str,
    silverStr,
    cashStr,
    savingsStr,
    debtsReceivableStr,
    inventoryStr,
    investmentsStr,
    debtsPayableStr,
    ratesState,
  ]);

  const handleReset = () => {
    setG24Str('');
    setG22Str('');
    setG21Str('');
    setG18Str('');
    setSilverStr('');
    setCashStr('');
    setSavingsStr('');
    setDebtsReceivableStr('');
    setInventoryStr('');
    setInvestmentsStr('');
    setDebtsPayableStr('');
    setCustomGoldStr('');
    setCustomSilverStr('');
    setIsCustomPricesEnabled(false);
    setIsHawlComplete(false);
  };

  const handleShareSummary = async () => {
    const symbol = activeSymbol;
    const text = isRTL
      ? `📊 حساب زكاة المال (تطبيق وَالْعَصْرِ)\n\n` +
        `• العملة: ${activeCurrencyConfig.nameAr}\n` +
        `• نصاب ${result.nisabStandard === 'gold' ? 'الذهب (٨٥غ)' : 'الفضة (٥٩٥غ)'}: ${result.hasValidMetalRates ? `${formatCurrencyAmount(result.nisabThreshold, result.currency, activeCurrencyConfig.decimals, true)} ${symbol}` : '—'}\n` +
        `• إجمالي الأصول الخاضعة للزكاة: ${result.hasValidInputs ? `${formatCurrencyAmount(result.netZakatableWealth, result.currency, activeCurrencyConfig.decimals, true)} ${symbol}` : '—'}\n` +
        `• الحالة: ${!result.hasValidInputs ? 'يرجى تصحيح المبالغ المدخلة' : result.isEligibleForZakat ? 'اكتمل النصاب والحول ✅ (وجبت الزكاة)' : result.isNisabReached ? 'بلغ النصاب ولم يكتمل الحول' : 'دون النصاب'}\n` +
        `• الحول مكتمل: ${result.isHawlComplete ? 'نعم' : 'لا'}\n` +
        `• مقدار الزكاة الواجبة (٢٫٥٪): ${result.hasValidInputs && result.hasValidMetalRates ? `${formatCurrencyAmount(result.zakatDue, result.currency, activeCurrencyConfig.decimals, true)} ${symbol}` : '—'}\n\n` +
        `﴿ ${ZAKAT_VERSE.arabicText} ﴾\n` +
        `«سورة البقرة: ٤٣» — تطبيق وَالْعَصْرِ`
      : language === 'en'
      ? `📊 Zakat al-Maal Summary (Wal-Asr App)\n\n` +
        `• Currency: ${activeCurrencyConfig.nameEn}\n` +
        `• Nisab Threshold (${result.nisabStandard === 'gold' ? 'Gold 85g' : 'Silver 595g'}): ${result.hasValidMetalRates ? `${formatCurrencyAmount(result.nisabThreshold, result.currency, activeCurrencyConfig.decimals, false)} ${symbol}` : '—'}\n` +
        `• Net Zakatable Wealth: ${result.hasValidInputs ? `${formatCurrencyAmount(result.netZakatableWealth, result.currency, activeCurrencyConfig.decimals, false)} ${symbol}` : '—'}\n` +
        `• Status: ${!result.hasValidInputs ? 'Review invalid amounts' : result.isEligibleForZakat ? 'Nisab and Hawl confirmed ✅ (Zakat due)' : result.isNisabReached ? 'Nisab reached; Hawl not confirmed' : 'Below Nisab'}\n` +
        `• Hawl completed: ${result.isHawlComplete ? 'Yes' : 'No'}\n` +
        `• Total Zakat Due (2.5%): ${result.hasValidInputs && result.hasValidMetalRates ? `${formatCurrencyAmount(result.zakatDue, result.currency, activeCurrencyConfig.decimals, false)} ${symbol}` : '—'}\n\n` +
        `"${ZAKAT_VERSE.translationEn}"\n` +
        `— Surah Al-Baqarah (2:43) · Wal-Asr`
      : `📊 Bilan de Zakat al-Maal (Application Wal-Asr)\n\n` +
        `• Devise : ${activeCurrencyConfig.nameFr}\n` +
        `• Seuil du Nissâb (${result.nisabStandard === 'gold' ? 'Or 85g' : 'Argent 595g'}) : ${result.hasValidMetalRates ? `${formatCurrencyAmount(result.nisabThreshold, result.currency, activeCurrencyConfig.decimals, false)} ${symbol}` : '—'}\n` +
        `• Patrimoine Net Zakatable : ${result.hasValidInputs ? `${formatCurrencyAmount(result.netZakatableWealth, result.currency, activeCurrencyConfig.decimals, false)} ${symbol}` : '—'}\n` +
        `• Statut : ${!result.hasValidInputs ? 'Vérifier les montants saisis' : result.isEligibleForZakat ? 'Nissâb et Hawl confirmés ✅ (Zakat due)' : result.isNisabReached ? 'Nissâb atteint, Hawl non confirmé' : 'En deçà du Nissâb'}\n` +
        `• Hawl accompli : ${result.isHawlComplete ? 'Oui' : 'Non'}\n` +
        `• Zakat à Acquitter (2,5%) : ${result.hasValidInputs && result.hasValidMetalRates ? `${formatCurrencyAmount(result.zakatDue, result.currency, activeCurrencyConfig.decimals, false)} ${symbol}` : '—'}\n\n` +
        `« ${ZAKAT_VERSE.translationFr} »\n` +
        `— Sourate Al-Baqarah (2:43) · Wal-Asr`;

    try {
      await Share.share({ message: text });
    } catch {}
  };

  const renderSectionHeader = (title: string, icon: keyof typeof Ionicons.glyphMap) => (
    <View style={[styles.sectionHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
      <Ionicons name={icon} size={18} color="#CFAE68" />
      <Text style={[styles.sectionHeaderText, { color: theme.textPrimary }]}>
        {title}
      </Text>
    </View>
  );

  const renderInputField = (
    label: string,
    value: string,
    onChangeText: (t: string) => void,
    suffix: string,
    placeholder: string = isRTL ? '٠' : '0',
    singleLineLabel: boolean = false
  ) => (
    <View style={[styles.inputRow, isRTL && { flexDirection: 'row-reverse' }]}>
      <Text
        numberOfLines={singleLineLabel ? 1 : undefined}
        adjustsFontSizeToFit={singleLineLabel}
        minimumFontScale={0.75}
        style={[styles.inputLabel, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}
      >
        {label}
      </Text>
      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: isDark ? 'rgba(0, 0, 0, 0.45)' : '#EDE8DF',
            borderColor: isDark ? 'rgba(207, 174, 104, 0.35)' : 'rgba(207, 174, 104, 0.50)',
          },
          isRTL && { flexDirection: 'row-reverse' },
        ]}
      >
        <TextInput
          style={[styles.inputField, { color: theme.textPrimary }, isRTL && { textAlign: 'right' }]}
          keyboardType="numeric"
          placeholder={placeholder}
          placeholderTextColor={isDark ? 'rgba(242, 231, 210, 0.35)' : '#9CA3AF'}
          value={value}
          onChangeText={onChangeText}
        />
        <Text style={[styles.inputSuffix, { color: isDark ? '#CFAE68' : '#835E24' }]}>{suffix}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.viewContainer}>
      <View style={styles.cardsContainer}>
        {/* 1. Bandeau Taux du Jour & Devise avec Titre Officiel (style Qibla) */}
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={18}
          angle="diagonal"
          innerBackgroundColor={theme.card}
          contentStyle={styles.cardPadding}
        >
          {/* Titre officiel dans la carte (style Qibla) */}
          <View style={styles.cardTitleBox}>
            <Text style={[styles.cardTitle, { color: theme.textSecondary }]}>
              {isRTL ? 'حاسبة زكاة المال' : language === 'en' ? 'CALCULATEUR DE ZAKAT AL-MAAL' : 'CALCULATEUR DE ZAKAT AL-MAAL'}
            </Text>
            <Text style={[styles.cardSubtitle, { color: theme.textMuted || theme.textSecondary }]}>
              {isRTL ? 'وفق الشريعة الإسلامية · معدل ٢٫٥٪ (١/٤٠)' : language === 'en' ? 'Sharia Compliant · Canonical Rate 2.5% (1/40th)' : 'Conforme au Fiqh · Taux légal de 2,5% (1/40ᵉ)'}
            </Text>
          </View>

          <View style={[styles.cardTitleDivider, { backgroundColor: isDark ? 'rgba(207, 174, 104, 0.2)' : 'rgba(207, 174, 104, 0.3)' }]} />

          <View style={[styles.liveStatusRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.liveIndicatorRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View
                style={[
                  styles.liveDot,
                  {
                    backgroundColor: ratesState.isLive
                      ? '#10B981'
                      : ratesState.lastUpdatedTimestamp
                      ? '#3B82F6'
                      : '#F59E0B',
                  },
                ]}
              />
              <Text
                style={[
                  styles.liveStatusText,
                  {
                    color: ratesState.isLive
                      ? '#10B981'
                      : ratesState.lastUpdatedTimestamp
                      ? '#3B82F6'
                      : '#F59E0B',
                  },
                ]}
              >
                {ratesState.isLive
                  ? (isRTL ? 'أحدث أسعار المعادن والعملات' : language === 'en' ? 'Latest metal & currency rates' : 'Derniers cours métaux et devises')
                  : ratesState.lastUpdatedTimestamp
                  ? (isRTL ? 'آخر أسعار متاحة' : language === 'en' ? 'Last available spot rates' : 'Derniers cours disponibles')
                  : (isRTL ? 'الأسعار غير متوفرة دون إنترنت' : language === 'en' ? 'Spot rates unavailable offline' : 'Cours indisponibles hors-ligne')}
              </Text>
            </View>

            <View style={[styles.liveRightRow, isRTL && { flexDirection: 'row-reverse' }]}>
              {ratesState.lastUpdatedTimestamp && (
                <Text style={[styles.lastUpdatedText, { color: theme.textSecondary }]}>
                  {isRTL
                    ? toArabicDigits(new Date(ratesState.lastUpdatedTimestamp).toLocaleString([], { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))
                    : new Date(ratesState.lastUpdatedTimestamp).toLocaleString([], { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                </Text>
              )}
              <TouchableOpacity
                style={[
                  styles.refreshBtn,
                  {
                    backgroundColor: isDark ? 'rgba(207, 174, 104, 0.15)' : 'rgba(207, 174, 104, 0.18)',
                    borderColor: isDark ? 'rgba(207, 174, 104, 0.6)' : '#B8860B',
                  },
                ]}
                onPress={() => { void fetchLiveZakatRates(); }}
                activeOpacity={0.65}
                disabled={ratesState.isLoading}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel={isRTL ? 'تحديث' : 'Actualiser'}
              >
                {ratesState.isLoading ? (
                  <ActivityIndicator size="small" color={isDark ? '#F2E7D2' : '#835E24'} />
                ) : (
                  <Ionicons name="sync" size={15} color={isDark ? '#F2E7D2' : '#835E24'} />
                )}
              </TouchableOpacity>
            </View>
          </View>

              {/* Message d'indisponibilité hors-ligne */}
              {!livePrices.hasValidRates && !isCustomPricesEnabled && (
                <View
                  style={[
                    styles.unavailableNoticeBox,
                    {
                      backgroundColor: isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)',
                      borderColor: 'rgba(245, 158, 11, 0.4)',
                    },
                    isRTL && { flexDirection: 'row-reverse' },
                  ]}
                >
                  <Ionicons name="information-circle-outline" size={22} color="#F59E0B" style={{ marginTop: 1 }} />
                  <View style={{ flex: 1, marginLeft: isRTL ? 0 : 10, marginRight: isRTL ? 10 : 0 }}>
                    <Text style={[styles.unavailableNoticeTitle, { color: '#F59E0B', textAlign: isRTL ? 'right' : 'left' }]}>
                      {isRTL ? 'تنبيه شرعي بشأن أسعار الذهب والفضة' : language === 'en' ? 'Notice: Sacred Precision of Zakat' : 'Avertissement : Exactitude sacrée de la Zakat'}
                    </Text>
                    <Text style={[styles.unavailableNoticeSub, { color: isDark ? '#E2E8F0' : '#475569', textAlign: isRTL ? 'right' : 'left' }]}>
                      {isRTL
                        ? 'الزكاة ركن معظّم وعبادة مالية مقدسة، وتطبيق وَالْعَصْرِ لا يضع أي أسعار تقديرية جزافية لتفادي الوقوع في الخطأ. يرجى الاتصال بالإنترنت والضغط على زر التحديث 🔄، أو تفعيل «تعديل الأسعار يدوياً» لإدخال سعر السوق المحلي بدقة.'
                        : language === 'en'
                        ? 'Zakat is a sacred pillar of Islam; no approximate rates are guessed by default to prevent errors. Please connect to the internet and tap Refresh 🔄, or check "Adjust metal prices manually" below.'
                        : "La Zakat étant un pilier sacré de l'Islam, aucun cours approximatif n'est inventé par défaut afin d'éviter toute erreur. Connectez-vous à Internet et appuyez sur Actualiser 🔄, ou cochez « Ajuster les cours manuellement » ci-dessous pour renseigner le cours local exact de votre orfèvre."}
                    </Text>
                  </View>
                </View>
              )}
              {ratesState.errorMessage && (
                <Text
                  style={[
                    styles.unavailableNoticeSub,
                    { color: '#F59E0B', marginTop: 6, textAlign: isRTL ? 'right' : 'left' },
                  ]}
                >
                  {ratesState.lastUpdatedTimestamp
                    ? (isRTL
                        ? 'تعذّر التحديث؛ يتم عرض آخر الأسعار المتاحة.'
                        : language === 'en'
                        ? 'Refresh failed; showing the previous available rates.'
                        : 'Actualisation impossible ; affichage des derniers cours disponibles.')
                    : (isRTL
                        ? 'تعذّر تحديث أسعار المعادن والعملات.'
                        : language === 'en'
                        ? 'Unable to refresh metal and currency rates.'
                        : 'Impossible d’actualiser les cours des métaux et des devises.')}
                </Text>
              )}

              {/* Sélecteur de Devise */}
              <Text style={[styles.fieldGroupTitle, { color: theme.textSecondary, marginTop: 12 }, isRTL && { textAlign: 'right' }]}>
                {isRTL ? 'اختر عملة الحساب:' : language === 'en' ? 'Calculation currency:' : 'Devise de calcul :'}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.currencyScroll}
                contentContainerStyle={isRTL ? { flexDirection: 'row-reverse' } : undefined}
              >
                {ZAKAT_CURRENCIES.map((curr) => {
                  const isSelected = curr.code === selectedCurrency;
                  return (
                    <TouchableOpacity
                      key={curr.code}
                      onPress={() => setSelectedCurrency(curr.code)}
                      style={[
                        styles.currencyPill,
                        {
                          backgroundColor: isSelected ? theme.badgeBg : (isDark ? '#25282F' : '#E5DFD5'),
                          borderColor: isSelected ? '#CFAE68' : (isDark ? 'rgba(207, 174, 104, 0.25)' : 'transparent'),
                          marginRight: isRTL ? 0 : 8,
                          marginLeft: isRTL ? 8 : 0,
                        },
                      ]}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.currencyPillText,
                          { color: isSelected ? '#F2E7D2' : (isDark ? '#F2E7D2' : '#374151') },
                        ]}
                      >
                        {isRTL ? curr.nameAr : `${curr.code} (${curr.symbol})`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Choix du Nissâb : Or ou Argent */}
              <Text style={[styles.fieldGroupTitle, { color: theme.textSecondary, marginTop: 14 }, isRTL && { textAlign: 'right' }]}>
                {isRTL ? 'معيار النصاب الشرعي:' : language === 'en' ? 'Reference Nisab threshold:' : 'Seuil du Nissâb de référence :'}
              </Text>
              <View style={[styles.nisabToggleRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <TouchableOpacity
                  style={[
                    styles.nisabOption,
                    {
                      backgroundColor: nisabStandard === 'gold' ? theme.badgeBg : (isDark ? '#1C1E22' : '#EDE8E0'),
                      borderColor: nisabStandard === 'gold' ? '#CFAE68' : (isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(207, 174, 104, 0.35)'),
                    },
                  ]}
                  onPress={() => setNisabStandard('gold')}
                >
                  <Text style={[styles.nisabOptionTitle, { color: nisabStandard === 'gold' ? '#F2E7D2' : theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
                    {isRTL ? 'نصاب الذهب (٨٥غ)' : language === 'en' ? 'Gold Nisab (85g)' : 'Nissâb Or (85g)'}
                  </Text>
                  <Text style={[styles.nisabOptionSub, { color: nisabStandard === 'gold' ? 'rgba(242, 231, 210, 0.85)' : theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                    {isRTL ? 'الأرجح للمعاملات المالية الحديثة' : language === 'en' ? 'Recommended for cash & savings' : 'Recommandé pour l’argent & l’épargne'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.nisabOption,
                    {
                      backgroundColor: nisabStandard === 'silver' ? theme.badgeBg : (isDark ? '#1C1E22' : '#EDE8E0'),
                      borderColor: nisabStandard === 'silver' ? '#CFAE68' : (isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(207, 174, 104, 0.35)'),
                    },
                  ]}
                  onPress={() => setNisabStandard('silver')}
                >
                  <Text style={[styles.nisabOptionTitle, { color: nisabStandard === 'silver' ? '#F2E7D2' : theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
                    {isRTL ? 'نصاب الفضة (٥٩٥غ)' : language === 'en' ? 'Silver Nisab (595g)' : 'Nissâb Argent (595g)'}
                  </Text>
                  <Text style={[styles.nisabOptionSub, { color: nisabStandard === 'silver' ? 'rgba(242, 231, 210, 0.85)' : theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                    {isRTL ? 'الأنفع للفقراء والمحتاجين' : language === 'en' ? 'More beneficial to the needy' : 'Plus favorable aux démunis'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Résumé des cours actuels */}
              <View
                style={[
                  styles.pricesSummaryRow,
                  {
                    backgroundColor: isDark ? 'rgba(0, 0, 0, 0.45)' : '#EDE8E0',
                    borderColor: isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(207, 174, 104, 0.35)',
                  },
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
              >
                <View style={styles.priceCol}>
                  <Text style={[styles.priceColLabel, { color: theme.textSecondary }]}>
                    {isRTL ? 'سعر غرام الذهب ٢٤ق' : language === 'en' ? '24K Gold / gram' : 'Or 24K / gramme'}
                  </Text>
                  <Text style={[styles.priceColValue, { color: isDark ? '#CFAE68' : '#835E24' }]}>
                    {result.hasValidGoldPrice
                      ? `${formatCurrencyAmount(result.goldPricePerGram24k, selectedCurrency, 2, isRTL)} ${activeSymbol}`
                      : (isRTL ? 'غير متوفر' : language === 'en' ? 'Unavailable' : 'Indisponible')}
                  </Text>
                </View>
                <View style={[styles.priceDivider, { backgroundColor: isDark ? 'rgba(207, 174, 104, 0.3)' : 'rgba(207, 174, 104, 0.35)' }]} />
                <View style={styles.priceCol}>
                  <Text style={[styles.priceColLabel, { color: theme.textSecondary }]}>
                    {isRTL ? 'سعر غرام الفضة' : language === 'en' ? 'Silver / gram' : 'Argent / gramme'}
                  </Text>
                  <Text style={[styles.priceColValue, { color: isDark ? '#CFAE68' : '#835E24' }]}>
                    {result.hasValidSilverPrice
                      ? `${formatCurrencyAmount(result.silverPricePerGram, selectedCurrency, 2, isRTL)} ${activeSymbol}`
                      : (isRTL ? 'غير متوفر' : language === 'en' ? 'Unavailable' : 'Indisponible')}
                  </Text>
                </View>
              </View>

              {/* Bouton pour forcer manuellement le prix du gramme */}
              <TouchableOpacity
                style={styles.toggleCustomPricesBtn}
                onPress={() => setIsCustomPricesEnabled(!isCustomPricesEnabled)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={isCustomPricesEnabled ? 'checkbox' : 'square-outline'}
                  size={17}
                  color={isDark ? '#CFAE68' : '#835E24'}
                />
                <Text style={[styles.toggleCustomPricesText, { color: isDark ? '#CFAE68' : '#835E24' }]}>
                  {isRTL ? 'تعديل أسعار الذهب والفضة يدوياً' : language === 'en' ? 'Adjust metal prices manually' : 'Ajuster les cours manuellement'}
                </Text>
              </TouchableOpacity>

              {isCustomPricesEnabled && (
                <View style={{ marginTop: 8 }}>
                  {renderInputField(
                    isRTL ? 'سعر الذهب ٢٤ق / غ :' : language === 'en' ? '24K Gold Price / g :' : 'Prix Or 24K / g :',
                    customGoldStr,
                    setCustomGoldStr,
                    activeSymbol,
                    livePrices.hasValidGoldPrice
                      ? (isRTL ? toArabicDigits(String(livePrices.goldPricePerGram24k)) : String(livePrices.goldPricePerGram24k))
                      : (isRTL ? 'مثال: ٩٥' : 'ex: 95'),
                    true
                  )}
                  {renderInputField(
                    isRTL ? 'سعر الفضة / غ :' : language === 'en' ? 'Silver Price / g :' : 'Prix Argent / g :',
                    customSilverStr,
                    setCustomSilverStr,
                    activeSymbol,
                    livePrices.hasValidSilverPrice
                      ? (isRTL ? toArabicDigits(String(livePrices.silverPricePerGram)) : String(livePrices.silverPricePerGram))
                      : (isRTL ? 'مثال: ١٫٢' : 'ex: 1.2'),
                    true
                  )}
                </View>
              )}
            </GoldBorderCard>

            {/* 2. Or et Métaux Précieux */}
            <GoldBorderCard
              borderWidth={1.2}
              borderRadius={18}
              angle="diagonal"
              innerBackgroundColor={theme.card}
              style={{ marginTop: 14 }}
              contentStyle={styles.cardPadding}
            >
              {renderSectionHeader(
                isRTL ? '١. الذهب والمعادن الثمينة (بالغرام)' : language === 'en' ? '1. Gold & Precious Metals (in grams)' : '1. Or & Métaux Précieux (en grammes)',
                'cube-outline'
              )}

              {renderInputField(
                isRTL ? 'ذهب عيار ٢٤ (خالص ١٠٠٪) :' : language === 'en' ? '24K Gold (100% pure) :' : 'Or 24 Carats (100% pur) :',
                g24Str,
                setG24Str,
                isRTL ? 'غ' : 'g'
              )}
              {renderInputField(
                isRTL ? 'ذهب عيار ٢٢ (٩١٫٧٪) :' : language === 'en' ? '22K Gold (91.7%) :' : 'Or 22 Carats (91,7%) :',
                g22Str,
                setG22Str,
                isRTL ? 'غ' : 'g'
              )}
              {renderInputField(
                isRTL ? 'ذهب عيار ٢١ (٨٧٫٥٪) :' : language === 'en' ? '21K Gold (87.5%) :' : 'Or 21 Carats (87,5%) :',
                g21Str,
                setG21Str,
                isRTL ? 'غ' : 'g'
              )}
              {renderInputField(
                isRTL ? 'ذهب عيار ١٨ (٧٥٫٠٪) :' : language === 'en' ? '18K Gold (75.0%) :' : 'Or 18 Carats (75,0%) :',
                g18Str,
                setG18Str,
                isRTL ? 'غ' : 'g'
              )}
              {renderInputField(
                isRTL ? 'الفضة الخالصة (سبائك أو حلي) :' : language === 'en' ? 'Pure Silver (bars or jewelry) :' : 'Argent métal (lingots ou bijoux) :',
                silverStr,
                setSilverStr,
                isRTL ? 'غ' : 'g'
              )}

              {result.totalGoldPureEquivalentGrams > 0 && (
                <View style={[styles.subSummaryRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={[styles.subSummaryLabel, { color: theme.textSecondary }]}>
                    {isRTL ? 'الوزن المعادل من الذهب الصافي (٢٤ق):' : language === 'en' ? '24K Pure Gold Equivalent :' : 'Équivalent Or Pur (24K) :'}
                  </Text>
                  <Text style={[styles.subSummaryValue, { color: isDark ? '#CFAE68' : '#835E24' }]}>
                    {isRTL
                      ? `${toArabicDigits(result.totalGoldPureEquivalentGrams)} غ (${formatCurrencyAmount(result.goldValue, selectedCurrency, 2, true)} ${activeSymbol})`
                      : `${result.totalGoldPureEquivalentGrams} g (${formatCurrencyAmount(result.goldValue, selectedCurrency, 2, false)} ${activeSymbol})`}
                  </Text>
                </View>
              )}
            </GoldBorderCard>

            {/* 3. Liquidités, Comptes & Épargne */}
            <GoldBorderCard
              borderWidth={1.2}
              borderRadius={18}
              angle="diagonal"
              innerBackgroundColor={theme.card}
              style={{ marginTop: 14 }}
              contentStyle={styles.cardPadding}
            >
              {renderSectionHeader(
                isRTL ? '٢. الأموال النقدية والمدخرات' : language === 'en' ? '2. Cash & Savings' : '2. Liquidités & Épargne',
                'wallet-outline'
              )}

              {renderInputField(
                isRTL ? 'النقود السائلة المتوفرة (كاش) :' : language === 'en' ? 'Cash in hand :' : 'Espèces disponibles en main :',
                cashStr,
                setCashStr,
                activeSymbol
              )}
              {renderInputField(
                isRTL ? 'الحسابات البنكية وحسابات التوفير :' : language === 'en' ? 'Bank accounts & savings :' : 'Comptes bancaires & livrets d’épargne :',
                savingsStr,
                setSavingsStr,
                activeSymbol
              )}
              {renderInputField(
                isRTL ? 'الديون المرجوة التحصيل (لك في ذمة غيرك) :' : language === 'en' ? 'Recoverable debts (owed to you) :' : 'Créances certaines récupérables :',
                debtsReceivableStr,
                setDebtsReceivableStr,
                activeSymbol
              )}
            </GoldBorderCard>

            {/* 4. Commerce & Investissements */}
            <GoldBorderCard
              borderWidth={1.2}
              borderRadius={18}
              angle="diagonal"
              innerBackgroundColor={theme.card}
              style={{ marginTop: 14 }}
              contentStyle={styles.cardPadding}
            >
              {renderSectionHeader(
                isRTL ? '٣. عروض التجارة والاستثمارات' : language === 'en' ? '3. Trade Assets & Investments' : '3. Biens Commerciaux & Investissements',
                'trending-up-outline'
              )}

              {renderInputField(
                isRTL ? 'عروض التجارة (البضائع المعدة للبيع) :' : language === 'en' ? 'Trade inventory for sale :' : 'Stock commercial destiné à la vente :',
                inventoryStr,
                setInventoryStr,
                activeSymbol
              )}
              {renderInputField(
                isRTL ? 'الأسهم، العملات المشفرة، الصناديق الاستثمارية :' : language === 'en' ? 'Stocks, cryptos & investments :' : 'Actions, cryptos & placements boursiers :',
                investmentsStr,
                setInvestmentsStr,
                activeSymbol
              )}
            </GoldBorderCard>

            {/* 5. Passif et Dettes à Déduire */}
            <GoldBorderCard
              borderWidth={1.2}
              borderRadius={18}
              angle="diagonal"
              innerBackgroundColor={theme.card}
              style={{ marginTop: 14 }}
              contentStyle={styles.cardPadding}
            >
              {renderSectionHeader(
                isRTL ? '٤. الديون العاجلة (تُخصم من الوعاء)' : language === 'en' ? '4. Immediate Debts (Deductible)' : '4. Dettes Immédiates (Déductibles)',
                'remove-circle-outline'
              )}

              {renderInputField(
                isRTL ? 'الديون المستحقة حالاً / فواتير متأخرة :' : language === 'en' ? 'Due debts & unpaid bills :' : 'Factures échues & dettes court terme :',
                debtsPayableStr,
                setDebtsPayableStr,
                activeSymbol
              )}
            </GoldBorderCard>

            {/* 6. Grand Bilan Officiel de la Zakat (Bordure Or 7-stops, fond de badge du thème dynamique) */}
            <GoldBorderCard
              borderWidth={2}
              borderRadius={22}
              angle="diagonal"
              glow={result.isEligibleForZakat}
              innerBackgroundColor={theme.badgeBg}
              style={{ marginTop: 20 }}
              contentStyle={styles.resultCardPadding}
            >
              <View style={[styles.resultTopRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <View>
                  <Text style={[styles.resultTitle, { color: '#F2E7D2', textAlign: isRTL ? 'right' : 'left' }]}>
                    {isRTL ? 'ملخص زكاة المال' : language === 'en' ? 'Official Zakat Assessment' : 'Bilan Officiel de Zakat'}
                  </Text>
                  <Text style={[styles.resultSub, { color: 'rgba(242, 231, 210, 0.85)', textAlign: isRTL ? 'right' : 'left' }]}>
                    {!result.hasValidInputs
                      ? (isRTL ? 'تحقق من المبالغ المدخلة' : language === 'en' ? 'Review entered amounts' : 'Vérifiez les montants saisis')
                      : !result.hasValidMetalRates
                      ? (isRTL ? 'النصاب: في انتظار تحديد السعر' : language === 'en' ? 'Nisab: Awaiting spot rates' : 'Nissâb : En attente du cours')
                      : isRTL
                      ? `النصاب: ${formatCurrencyAmount(result.nisabThreshold, selectedCurrency, activeCurrencyConfig.decimals, true)} ${activeSymbol}`
                      : language === 'en'
                      ? `Nisab: ${formatCurrencyAmount(result.nisabThreshold, selectedCurrency, activeCurrencyConfig.decimals, false)} ${activeSymbol}`
                      : `Nissâb : ${formatCurrencyAmount(result.nisabThreshold, selectedCurrency, activeCurrencyConfig.decimals, false)} ${activeSymbol}`}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: !result.hasValidInputs || !result.hasValidMetalRates
                        ? '#F59E0B'
                        : result.isEligibleForZakat
                        ? '#10B981'
                        : 'rgba(242, 231, 210, 0.22)',
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      !result.hasValidInputs || !result.hasValidMetalRates
                        ? 'alert-circle'
                        : result.isEligibleForZakat
                        ? 'checkmark-circle'
                        : 'information-circle'
                    }
                    size={16}
                    color="#F2E7D2"
                  />
                  <Text style={styles.statusBadgeText}>
                    {!result.hasValidInputs
                      ? (isRTL ? 'مبالغ غير صالحة' : language === 'en' ? 'Check Amounts' : 'Saisie à vérifier')
                      : !result.hasValidMetalRates
                      ? (isRTL ? 'السعر مطلوب' : language === 'en' ? 'Rates Needed' : 'Cours Requis')
                      : result.isEligibleForZakat
                      ? (isRTL ? 'اكتمل الحول' : language === 'en' ? 'Hawl Complete' : 'Hawl accompli')
                      : result.isNisabReached
                      ? (isRTL ? 'الحول مطلوب' : language === 'en' ? 'Hawl Required' : 'Hawl requis')
                      : (isRTL ? 'دون النصاب' : language === 'en' ? 'Below Nisab' : 'Sous le Nissâb')}
                  </Text>
                </View>
              </View>

              {/* Montant Net Zakatable */}
              <View style={[styles.resultLine, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={styles.resultLineLabel}>
                  {isRTL ? 'صافي الوعاء الزكوي الخاضع للزكاة:' : language === 'en' ? 'Net Zakatable Wealth :' : 'Patrimoine Net Zakatable :'}
                </Text>
                <Text style={styles.resultLineValue}>
                  {result.hasValidInputs
                    ? `${formatCurrencyAmount(result.netZakatableWealth, selectedCurrency, activeCurrencyConfig.decimals, isRTL)} ${activeSymbol}`
                    : '—'}
                </Text>
              </View>

              <View style={styles.goldDivider} />

              <TouchableOpacity
                style={[styles.toggleCustomPricesBtn, isRTL && { flexDirection: 'row-reverse' }]}
                onPress={() => setIsHawlComplete((current) => !current)}
                activeOpacity={0.7}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isHawlComplete }}
              >
                <Ionicons
                  name={isHawlComplete ? 'checkbox' : 'square-outline'}
                  size={17}
                  color={isDark ? '#CFAE68' : '#835E24'}
                />
                <Text style={[styles.toggleCustomPricesText, { color: isDark ? '#CFAE68' : '#835E24' }]}>
                  {isRTL
                    ? 'أؤكد مرور حول قمري كامل على بلوغ النصاب'
                    : language === 'en'
                    ? 'I confirm the nisab was held for one full lunar year'
                    : 'Je confirme la détention du nisâb pendant une année lunaire complète'}
                </Text>
              </TouchableOpacity>

              {/* Montant de la Zakat à acquitter */}
              <View style={styles.zakatDueBlock}>
                <Text style={styles.zakatDueTitle}>
                  {isRTL ? 'مقدار الزكاة الواجب إخراجها (٢٫٥٪) :' : language === 'en' ? 'Total Zakat Due (2.5%) :' : 'Zakat al-Maal à Acquitter (2,5%) :'}
                </Text>
                <Text style={styles.zakatDueBigAmount}>
                  {!result.hasValidMetalRates || !result.hasValidInputs
                    ? '—'
                    : `${formatCurrencyAmount(result.zakatDue, selectedCurrency, activeCurrencyConfig.decimals, isRTL)} ${activeSymbol}`}
                </Text>
                {!result.hasValidInputs && (
                  <Text style={[styles.hawlReminder, { color: '#FCA5A5', textAlign: isRTL ? 'right' : 'center' }]}>
                    {isRTL
                      ? 'أحد المبالغ غير صالح. صحّح الإدخال قبل اعتماد الحساب.'
                      : language === 'en'
                      ? 'One or more amounts are invalid. Correct the entries before relying on this calculation.'
                      : 'Un ou plusieurs montants sont invalides. Corrigez les saisies avant de vous fier au calcul.'}
                  </Text>
                )}
                <Text style={[styles.hawlReminder, { textAlign: isRTL ? 'right' : 'center' }]}>
                  {!result.hasValidMetalRates
                    ? (isRTL
                        ? '⚠️ الزكاة عبادة مقدسة: لا يمكن احتساب وجوب الزكاة ومقدارها دون تحديد سعر الذهب أو الفضة بدقة شرعية.'
                        : language === 'en'
                        ? '⚠️ Zakat is sacred: Exact calculation requires valid rates or your manual input.'
                        : '⚠️ La Zakat étant sacrée : Le calcul exact requiert les cours officiels certifiés en direct ou votre saisie manuelle.')
                    : (isRTL
                        ? 'لا تجب الزكاة إلا باجتماع بلوغ النصاب واكتمال الحول القمري.'
                        : language === 'en'
                        ? 'Zakat is due only when both the nisab and a complete lunar year (Hawl) are fulfilled.'
                        : 'La Zakat n’est due que si le nisâb est atteint et que le hawl (année lunaire complète) est accompli.')}
                </Text>
              </View>

              {/* Actions : Partager & Réinitialiser */}
              <View style={[styles.actionsRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <TouchableOpacity
                  style={styles.shareBtn}
                  onPress={handleShareSummary}
                  activeOpacity={0.8}
                >
                  <Ionicons name="share-social-outline" size={17} color="#081c15" />
                  <Text style={styles.shareBtnText}>
                    {isRTL ? 'مشاركة التقرير' : language === 'en' ? 'Share Summary' : 'Partager le récapitulatif'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.resetBtn}
                  onPress={handleReset}
                  activeOpacity={0.7}
                >
                  <Ionicons name="refresh-outline" size={16} color="#F2E7D2" />
                  <Text style={styles.resetBtnText}>
                    {isRTL ? 'مسح الكل' : language === 'en' ? 'Clear All' : 'Effacer'}
                  </Text>
                </TouchableOpacity>
              </View>
            </GoldBorderCard>

            {/* 7. Carte Officielle du Verset de la Zakat (Charte walasr-verse-cards) */}
            <GoldBorderCard
              borderWidth={1.5}
              borderRadius={18}
              angle="diagonal"
              innerBackgroundColor={theme.card}
              style={{ marginTop: 18 }}
              contentStyle={styles.cardPadding}
            >
              {/* Calligraphie coranique KFGQPCHafs */}
              <View style={styles.verseArabicBox}>
                <Text style={[styles.verseArabicText, { color: isDark ? '#F2E7D2' : theme.textPrimary }]}>
                  ﴿ {ZAKAT_VERSE.arabicText} ﴾
                </Text>
              </View>

              {/* Traduction contextuelle */}
              <View style={styles.verseTranslationBox}>
                <Text style={[styles.verseTranslationText, { color: theme.textSecondary }]}>
                  « {language === 'en'
                    ? ZAKAT_VERSE.translationEn
                    : language === 'ar'
                    ? ZAKAT_VERSE.reflectionAr
                    : ZAKAT_VERSE.translationFr} »
                </Text>
              </View>

              {/* Ligne de pied : Référence & Actions (Play Or Wal-Asr, Lire dans le Coran, Partager) */}
              <View style={[styles.verseFooterRow, { borderTopColor: isDark ? 'rgba(242, 231, 210, 0.2)' : 'rgba(207, 174, 104, 0.3)' }, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.verseRefGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={[styles.verseRefSurah, { color: isDark ? '#CFAE68' : '#835E24' }]}>
                    {isRTL ? 'سورة البقرة' : language === 'en' ? 'Surah Al-Baqarah' : 'Sourate Al-Baqarah'}
                  </Text>
                  <Text style={[styles.verseRefAyah, { color: theme.textSecondary }]}>
                    {isRTL ? '· ٢:٤٣' : '· 2:43'}
                  </Text>
                </View>

                <View style={styles.verseActionsGroup}>
                  {/* Bouton Audio Or Wal-Asr 7-stops */}
                  <GoldBorderCard
                    borderWidth={1}
                    borderRadius={16}
                    angle="diagonal"
                    glow={isVersePlaying}
                    innerGradient={true}
                  >
                    <TouchableOpacity
                      style={styles.verseIconActionBtn}
                      onPress={handlePlayZakatVerse}
                      activeOpacity={0.75}
                      accessibilityLabel={isVersePlaying ? 'Pause' : 'Écouter le verset'}
                    >
                      <Ionicons
                        name={isVerseLoading ? 'reload' : isVersePlaying ? 'pause' : 'play'}
                        size={14}
                        color="#081c15"
                        style={!isVersePlaying && !isVerseLoading ? { marginLeft: 1 } : undefined}
                      />
                    </TouchableOpacity>
                  </GoldBorderCard>

                  {/* Bouton Consulter dans le Coran */}
                  {onOpenQuranToAyah && (
                    <GoldBorderCard
                      borderWidth={1}
                      borderRadius={16}
                      angle="diagonal"
                      innerBackgroundColor={isDark ? '#25282F' : '#E5DFD5'}
                    >
                      <TouchableOpacity
                        style={styles.verseIconActionBtn}
                        onPress={() => onOpenQuranToAyah(ZAKAT_VERSE.surahNumber, ZAKAT_VERSE.ayahNumber)}
                        activeOpacity={0.75}
                        accessibilityLabel="Lire dans le Saint Coran"
                      >
                        <Ionicons name="book-outline" size={14} color={theme.textPrimary} />
                      </TouchableOpacity>
                    </GoldBorderCard>
                  )}

                  {/* Bouton Partager le Verset */}
                  <GoldBorderCard
                    borderWidth={1}
                    borderRadius={16}
                    angle="diagonal"
                    innerBackgroundColor={isDark ? '#25282F' : '#E5DFD5'}
                  >
                    <TouchableOpacity
                      style={styles.verseIconActionBtn}
                      onPress={() => setVerseShareModalVisible(true)}
                      activeOpacity={0.75}
                      accessibilityLabel="Partager le verset"
                    >
                      <Ionicons name="share-social-outline" size={14} color={theme.textPrimary} />
                    </TouchableOpacity>
                  </GoldBorderCard>
                </View>
              </View>
            </GoldBorderCard>
      </View>

      {/* Modal de Partage du Verset */}
      <VerseShareModal
        visible={verseShareModalVisible}
        surahNumber={ZAKAT_VERSE.surahNumber}
        ayahNumber={ZAKAT_VERSE.ayahNumber}
        arabicText={ZAKAT_VERSE.arabicText}
        translationFr={ZAKAT_VERSE.translationFr}
        translationEn={ZAKAT_VERSE.translationEn}
        language={language}
        onClose={() => setVerseShareModalVisible(false)}
      />
    </View>
  );
};

export const ZakatModal: React.FC<Props> = ({
  visible,
  onClose,
  language = 'fr',
  onOpenQuranToAyah,
}) => {
  if (!visible) return null;
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#121316' }} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={{ paddingVertical: 14 }}>
          <ZakatView
            onClose={onClose}
            language={language}
            onOpenQuranToAyah={onOpenQuranToAyah}
          />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  viewContainer: {
    paddingHorizontal: 14,
  },
  cardsContainer: {},
  safeArea: {
    flex: 1,
  },
  cardTitleBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
    paddingBottom: 4,
  },
  cardTitle: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  cardSubtitle: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
    marginTop: 3,
    textAlign: 'center',
  },
  cardTitleDivider: {
    height: 1,
    marginVertical: 10,
  },
  liveRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  refreshBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
  },
  cardPadding: {
    padding: 14,
  },
  resultCardPadding: {
    padding: 16,
  },
  liveStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  liveStatusText: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  lastUpdatedText: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
  },
  unavailableNoticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  unavailableNoticeTitle: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  unavailableNoticeSub: {
    fontSize: 11.5,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 16,
    marginTop: 3,
  },
  fieldGroupTitle: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
  },
  currencyScroll: {
    marginTop: 6,
  },
  currencyPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    marginRight: 8,
    borderWidth: 1,
  },
  currencyPillText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_600SemiBold',
  },
  nisabToggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  nisabOption: {
    flex: 1,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  nisabOptionTitle: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  nisabOptionSub: {
    fontSize: 10.5,
    fontFamily: 'Outfit_500Medium',
    marginTop: 2,
  },
  pricesSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  priceCol: {
    flex: 1,
    alignItems: 'center',
  },
  priceColLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
  },
  priceColValue: {
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    marginTop: 2,
  },
  priceDivider: {
    width: 1,
    height: 28,
  },
  toggleCustomPricesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    alignSelf: 'center',
  },
  toggleCustomPricesText: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionHeaderText: {
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 9,
  },
  inputLabel: {
    fontSize: 12.5,
    fontFamily: 'Outfit_500Medium',
    flex: 1,
    marginHorizontal: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    width: 130,
    height: 38,
  },
  inputField: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
    padding: 0,
  },
  inputSuffix: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    marginHorizontal: 3,
  },
  subSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(207, 174, 104, 0.2)',
  },
  subSummaryLabel: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
  },
  subSummaryValue: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
  },
  resultTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resultTitle: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  resultSub: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  statusBadgeText: {
    color: '#F2E7D2',
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
  },
  resultLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  resultLineLabel: {
    color: 'rgba(242, 231, 210, 0.9)',
    fontSize: 13,
    fontFamily: 'Outfit_500Medium',
  },
  resultLineValue: {
    color: '#F2E7D2',
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
  },
  goldDivider: {
    height: 1,
    backgroundColor: 'rgba(242, 231, 210, 0.25)',
    marginVertical: 12,
  },
  zakatDueBlock: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  zakatDueTitle: {
    color: '#F2E7D2',
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
    marginBottom: 4,
  },
  zakatDueBigAmount: {
    color: '#F2E7D2',
    fontSize: 28,
    fontFamily: 'Outfit_900Black',
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
  },
  hawlReminder: {
    color: 'rgba(242, 231, 210, 0.85)',
    fontSize: 11.5,
    fontFamily: 'Outfit_400Regular',
    marginTop: 8,
    lineHeight: 16,
    paddingHorizontal: 6,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 16,
  },
  shareBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#CFAE68',
    paddingVertical: 11,
    borderRadius: 12,
  },
  shareBtnText: {
    color: '#081c15',
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(242, 231, 210, 0.35)',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  resetBtnText: {
    color: '#F2E7D2',
    fontSize: 13,
    fontFamily: 'Outfit_600SemiBold',
  },
  verseArabicBox: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  verseArabicText: {
    fontFamily: 'KFGQPCHafs',
    fontSize: 21,
    lineHeight: 38,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  verseTranslationBox: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  verseTranslationText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  verseFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    borderTopWidth: 1,
    paddingTop: 10,
  },
  verseRefGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  verseRefSurah: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 13,
  },
  verseRefAyah: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
  },
  verseActionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  verseIconActionBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
