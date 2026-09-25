import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Rect, G, SvgXml } from 'react-native-svg';
import * as Location from 'expo-location';
import { MIHRAB_FOREGROUND_SVG_INLINED } from '../assets/mihrabSvg';

import {
  AppSettings,
  PREDEFINED_CITIES,
  CALCULATION_METHODS,
  CalculationMethodKey,
  MadhabKey,
  getCityDisplayName,
  getAutomatedPrayerProfile,
  AutomatedPrayerProfile,
} from '../lib/settingsService';
import { TRANSLATIONS, SupportedLanguage } from '../lib/i18n/translations';

// Charte Graphique Officielle
const BRAND = {
  bg: '#0F4D44', // Vert émeraude profond officiel (01_mihrab)
  cream: '#F2E7D2', // Beige crème pierre du Mihrab
  creamMuted: 'rgba(242, 231, 210, 0.72)',
  creamSubtle: 'rgba(242, 231, 210, 0.1)',
  border: 'rgba(242, 231, 210, 0.22)',
  gold: '#D4AF37', // Or noble de la Kiswa
  goldMuted: 'rgba(212, 175, 55, 0.18)',
};

interface OnboardingFlowProps {
  initialSettings: AppSettings;
  onComplete: (updated: Partial<AppSettings>) => void;
}

export function OnboardingFlow({ initialSettings, onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState<number>(1);
  const [lang, setLang] = useState<SupportedLanguage>(initialSettings.language || 'fr');
  const [langModalVisible, setLangModalVisible] = useState(false);

  const [detectingGps, setDetectingGps] = useState<boolean>(false);
  const [detectedCityName, setDetectedCityName] = useState<string | null>(null);

  // Local state for onboarding selections
  const [selectedCity, setSelectedCity] = useState(initialSettings.selectedCity);
  const [locationMode, setLocationMode] = useState<'gps' | 'city'>(initialSettings.locationMode);
  const [autoProfile, setAutoProfile] = useState<AutomatedPrayerProfile>(() =>
    getAutomatedPrayerProfile(initialSettings.selectedCity.country, undefined, initialSettings.selectedCity.latitude, initialSettings.selectedCity.longitude)
  );
  const [method, setMethod] = useState<CalculationMethodKey>(() => autoProfile.method || initialSettings.calculationMethod);
  const [madhab, setMadhab] = useState<MadhabKey>(() => autoProfile.madhab || initialSettings.madhab);
  const [isCustomMethodExpanded, setIsCustomMethodExpanded] = useState<boolean>(false);

  const t = TRANSLATIONS[lang];
  const isRTL = lang === 'ar';

  const handleDetectGps = async () => {
    setDetectingGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        let name = 'Position Détectée';
        let country: string | undefined;
        let countryCode: string | undefined;
        try {
          const [geo] = await Location.reverseGeocodeAsync({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          });
          if (geo?.city) name = geo.city;
          if (geo?.country) country = geo.country;
          if (geo?.isoCountryCode) countryCode = geo.isoCountryCode;
        } catch (_) {}
        setDetectedCityName(name);
        setLocationMode('gps');

        // Automatisation globale des prières selon le pays / coordonnées GPS
        const prof = getAutomatedPrayerProfile(country, countryCode, loc.coords.latitude, loc.coords.longitude);
        setAutoProfile(prof);
        setMethod(prof.method);
        setMadhab(prof.madhab);
      }
    } catch (e) {
      console.log('GPS detection error:', e);
    } finally {
      setDetectingGps(false);
    }
  };

  const handleSelectCity = (city: typeof PREDEFINED_CITIES[0]) => {
    setSelectedCity(city);
    setLocationMode('city');

    // Automatisation globale des prières selon la ville choisie
    const prof = getAutomatedPrayerProfile(city.country, undefined, city.latitude, city.longitude);
    setAutoProfile(prof);
    setMethod(prof.method);
    setMadhab(prof.madhab);
  };

  const handleFinish = () => {
    onComplete({
      locationMode,
      selectedCity,
      calculationMethod: method,
      madhab,
      highLatitudeRule: autoProfile.highLatitudeRule,
      language: lang,
      hasCompletedOnboarding: true,
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: BRAND.bg }]}>
      <StatusBar barStyle="light-content" backgroundColor={BRAND.bg} />

      {/* Top Bar with Language Selector and Navigation */}
      <View style={styles.topBar}>
        {step > 1 ? (
          <TouchableOpacity style={styles.navBtn} onPress={() => setStep(step - 1)}>
            <Ionicons name="arrow-back" size={22} color={BRAND.cream} />
          </TouchableOpacity>
        ) : (
          <View style={styles.navPlaceholder} />
        )}

        {/* Step Indicator Dots */}
        <View style={styles.indicatorRow}>
          {[1, 2, 3, 4].map((i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor: step === i ? BRAND.gold : 'rgba(242, 231, 210, 0.25)',
                  width: step === i ? 22 : 6,
                },
              ]}
            />
          ))}
        </View>

        {/* Language Pill Selector */}
        <TouchableOpacity
          style={styles.langPill}
          onPress={() => setLangModalVisible(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="globe-outline" size={15} color={BRAND.gold} style={{ marginRight: 6 }} />
          <Text style={styles.langPillText}>{t.languageName}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* STEP 1 : GREETING & VALUE PROPOSITION */}
        {step === 1 && (
          <View style={styles.stepContainer}>
            {/* Icône officielle de l'application (Mihrab Vector SVG) */}
            <View style={styles.heroIconBox}>
              <SvgXml xml={MIHRAB_FOREGROUND_SVG_INLINED} width={60} height={103} />
            </View>

            {/* Arabic Calligraphic Greeting */}
            <Text style={styles.arabicGreeting}>{t.salam}</Text>

            {/* Translation in subtle italic */}
            <Text style={styles.greetingTranslation}>{t.salamTranslation}</Text>

            {/* Welcome Title & Subtitle */}
            <Text style={styles.welcomeTitle}>{t.welcomeTitle}</Text>
            <Text style={styles.welcomeSubtitle}>{t.welcomeSubtitle}</Text>

            {/* ── Bloc Sourate Al-'Asr ── */}
            <View style={styles.surahCard}>
              {/* Badge titre */}
              <View style={styles.surahBadgeRow}>
                <View style={styles.surahBadgePill}>
                  <Text style={styles.surahBadgeText}>{t.surahAsrBadge}</Text>
                </View>
              </View>

              {/* Texte arabe de la sourate */}
              <Text style={styles.surahArabic}>{t.surahAsrArabic}</Text>

              {/* Séparateur décoratif */}
              <View style={styles.surahDivider}>
                <View style={styles.surahDividerLine} />
                <Text style={styles.surahDividerDot}>✦</Text>
                <View style={styles.surahDividerLine} />
              </View>

              {/* Traduction */}
              <Text style={styles.surahTranslation}>{t.surahAsrTranslation}</Text>

              {/* Réflexion */}
              <Text style={styles.surahReflection}>{t.surahAsrReflection}</Text>
            </View>

            {/* Feature Cards */}
            <View style={styles.featuresList}>
              <View style={styles.featureCard}>
                <View style={[styles.featureIconWrap, { backgroundColor: BRAND.goldMuted }]}>
                  <Ionicons name="compass" size={20} color={BRAND.gold} />
                </View>
                <View style={styles.featureTextWrap}>
                  <Text style={styles.featureTitle}>{t.featureOfflineTitle}</Text>
                  <Text style={styles.featureDesc}>{t.featureOfflineDesc}</Text>
                </View>
              </View>

              <View style={styles.featureCard}>
                <View style={[styles.featureIconWrap, { backgroundColor: BRAND.goldMuted }]}>
                  <Ionicons name="shield-checkmark" size={20} color={BRAND.gold} />
                </View>
                <View style={styles.featureTextWrap}>
                  <Text style={styles.featureTitle}>{t.featurePrivacyTitle}</Text>
                  <Text style={styles.featureDesc}>{t.featurePrivacyDesc}</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* STEP 2 : LOCATION */}
        {step === 2 && (
          <View style={styles.stepContainer}>
            <View style={styles.stepIconBox}>
              <Ionicons name="location-sharp" size={32} color={BRAND.gold} />
            </View>
            <Text style={styles.stepTitle}>{t.stepLocationTitle}</Text>
            <Text style={styles.stepDesc}>{t.stepLocationDesc}</Text>

            {/* GPS Detection Button */}
            <TouchableOpacity
              style={[
                styles.gpsActionBtn,
                locationMode === 'gps' && styles.selectedActionBtn,
              ]}
              onPress={handleDetectGps}
              disabled={detectingGps}
              activeOpacity={0.8}
            >
              <View style={styles.btnIconWrap}>
                {detectingGps ? (
                  <ActivityIndicator size="small" color={BRAND.gold} />
                ) : (
                  <Ionicons name="navigate-circle" size={28} color={BRAND.gold} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.gpsBtnTitle}>
                  {detectingGps
                    ? t.detectingGps
                    : detectedCityName
                    ? `${t.gpsDetected} (${detectedCityName})`
                    : t.useGpsBtn}
                </Text>
                <Text style={styles.gpsBtnSub}>
                  {locationMode === 'gps' ? '✓ Mode sélectionné' : 'Position haute précision'}
                </Text>
              </View>
            </TouchableOpacity>

            <Text style={styles.orDividerText}>— {t.orChooseCity} —</Text>

            {/* Quick Cities Grid */}
            <View style={styles.citiesGrid}>
              {PREDEFINED_CITIES.slice(0, 10).map((city) => {
                const isSelected = locationMode === 'city' && selectedCity.id === city.id;
                return (
                  <TouchableOpacity
                    key={city.id}
                    style={[styles.cityChip, isSelected && styles.cityChipSelected]}
                    onPress={() => handleSelectCity(city)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.cityFlag}>{city.flag}</Text>
                    <Text style={[styles.cityName, isSelected && styles.cityNameSelected]}>
                      {getCityDisplayName(city, lang)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* STEP 3 : JURISPRUDENCE & METHODE DE CALCUL AUTOMATISÉE */}
        {step === 3 && (
          <View style={styles.stepContainer}>
            <View style={styles.stepIconBox}>
              <Ionicons name="book-outline" size={32} color={BRAND.gold} />
            </View>
            <Text style={styles.stepTitle}>
              {lang === 'ar' ? 'الفقه ومواقيت الصلاة' : lang === 'en' ? 'Jurisprudence & Prayer Times' : 'Jurisprudence & Calcul des Prières'}
            </Text>
            <Text style={styles.stepDesc}>
              {lang === 'ar'
                ? 'تم ضبط طريقة الحساب تلقائياً لتناسب منطقتك، مع اختيار مذهبك لصلاة العصر.'
                : lang === 'en'
                ? 'The calculation method is automatically tailored to your location. Select your Asr Madhab.'
                : 'La méthode est automatiquement adaptée à votre région. Choisissez votre école pour la prière du Asr.'}
            </Text>

            {/* 1. SECTION MADHAB AU PREMIER PLAN */}
            <View style={{ width: '100%', marginBottom: 20 }}>
              <View style={[styles.sectionHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="school-outline" size={16} color={BRAND.gold} />
                <Text style={styles.sectionHeaderTitle}>{t.madhabTitle}</Text>
              </View>
              <Text style={[styles.sectionHeaderSub, isRTL && { textAlign: 'right' }]}>
                {lang === 'ar'
                  ? 'يحدد وقت دخول صلاة العصر بناءً على طول ظل الشيء'
                  : lang === 'en'
                  ? 'Sets Asr entry time based on the shadow length rule'
                  : "Détermine l'heure d'entrée du Asr selon la règle de l'ombre"}
              </Text>

              <View style={styles.madhabRow}>
                <TouchableOpacity
                  style={[styles.madhabCard, madhab === 'shafi' && styles.madhabCardSelected]}
                  onPress={() => setMadhab('shafi')}
                  activeOpacity={0.8}
                >
                  <View style={[styles.cardHeaderWithCheck, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={[styles.madhabName, madhab === 'shafi' && styles.madhabNameSelected]}>
                      {t.madhabStandard}
                    </Text>
                    {madhab === 'shafi' && (
                      <Ionicons name="checkmark-circle" size={18} color={BRAND.gold} />
                    )}
                  </View>
                  <Text style={styles.madhabDesc}>{t.madhabStandardDesc}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.madhabCard, madhab === 'hanafi' && styles.madhabCardSelected]}
                  onPress={() => setMadhab('hanafi')}
                  activeOpacity={0.8}
                >
                  <View style={[styles.cardHeaderWithCheck, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={[styles.madhabName, madhab === 'hanafi' && styles.madhabNameSelected]}>
                      {t.madhabHanafi}
                    </Text>
                    {madhab === 'hanafi' && (
                      <Ionicons name="checkmark-circle" size={18} color={BRAND.gold} />
                    )}
                  </View>
                  <Text style={styles.madhabDesc}>{t.madhabHanafiDesc}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 2. SECTION METHODE DE CALCUL AUTOMATISÉE */}
            <View style={{ width: '100%', marginBottom: 12 }}>
              <View style={[styles.sectionHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="sparkles" size={16} color={BRAND.gold} />
                <Text style={styles.sectionHeaderTitle}>{t.stepMethodTitle}</Text>
              </View>

              {/* Carte de la méthode automatique recommandée */}
              <View style={styles.autoMethodCard}>
                <View style={[styles.autoBadge, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="checkmark-done" size={15} color={BRAND.gold} />
                  <Text style={styles.autoBadgeText}>
                    {lang === 'ar'
                      ? `موصى به تلقائياً : ${autoProfile.regionNameAr}`
                      : lang === 'en'
                      ? `Auto-recommended for ${autoProfile.regionNameEn}`
                      : `Recommandé automatiquement : ${autoProfile.regionNameFr}`}
                  </Text>
                </View>

                <Text style={[styles.autoMethodTitle, isRTL && { textAlign: 'right' }]}>
                  {CALCULATION_METHODS.find((m) => m.key === method)?.label || method}
                </Text>

                <Text style={[styles.autoMethodSub, isRTL && { textAlign: 'right' }]}>
                  {lang === 'ar'
                    ? autoProfile.reasonAr
                    : lang === 'en'
                    ? autoProfile.reasonEn
                    : autoProfile.reasonFr}
                </Text>

                {/* Bouton pour personnaliser si besoin */}
                <TouchableOpacity
                  style={[styles.customMethodToggleBtn, isRTL && { flexDirection: 'row-reverse' }]}
                  onPress={() => setIsCustomMethodExpanded((prev) => !prev)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={isCustomMethodExpanded ? 'chevron-up' : 'settings-outline'}
                    size={14}
                    color={BRAND.creamMuted}
                  />
                  <Text style={styles.customMethodToggleText}>
                    {isCustomMethodExpanded
                      ? (lang === 'ar' ? 'طي خيارات الطرق الأخرى' : lang === 'en' ? 'Hide other calculation methods' : 'Masquer les autres méthodes')
                      : (lang === 'ar' ? 'تعديل لطريقة خاصة أو مسجد محدد...' : lang === 'en' ? 'Change method (for specific mosque or rule)...' : 'Modifier pour une situation spécifique / mosquée...')}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Liste déroulante des autres méthodes si dépliée */}
              {isCustomMethodExpanded && (
                <View style={[styles.optionsList, { marginTop: 10 }]}>
                  {CALCULATION_METHODS.map((m) => {
                    const isSelected = method === m.key;
                    return (
                      <TouchableOpacity
                        key={m.key}
                        style={[styles.optionCard, isSelected && styles.optionCardSelected]}
                        onPress={() => setMethod(m.key)}
                        activeOpacity={0.8}
                      >
                        <View style={styles.optionRadio}>
                          {isSelected && <View style={styles.optionRadioInner} />}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.optionTitle, isSelected && styles.optionTitleSelected]}>
                            {m.label}
                          </Text>
                          <Text style={styles.optionDesc}>{m.description}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          </View>
        )}

        {/* STEP 4 : READY & RECAP COMPLET */}
        {step === 4 && (
          <View style={styles.stepContainer}>
            <View style={[styles.stepIconBox, { backgroundColor: BRAND.goldMuted }]}>
              <Ionicons name="checkmark-done-circle" size={44} color={BRAND.gold} />
            </View>
            <Text style={styles.stepTitle}>{t.stepReadyTitle}</Text>
            <Text style={styles.stepDesc}>{t.stepReadyDesc}</Text>

            {/* Recap Box Complet avec Madhab et Calcul */}
            <View style={styles.recapCard}>
              <View style={[styles.recapRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="location" size={18} color={BRAND.gold} />
                <Text style={styles.recapLabel}>{t.stepLocationTitle} :</Text>
                <Text style={styles.recapValue}>
                  {locationMode === 'gps'
                    ? (detectedCityName ? `GPS (${detectedCityName})` : 'Position GPS automatique')
                    : selectedCity.name}
                </Text>
              </View>

              <View style={styles.recapDivider} />

              <View style={[styles.recapRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="school" size={18} color={BRAND.gold} />
                <Text style={styles.recapLabel}>{t.madhabTitle} :</Text>
                <Text style={styles.recapValue}>
                  {madhab === 'hanafi' ? t.madhabHanafi : t.madhabStandard}
                </Text>
              </View>

              <View style={styles.recapDivider} />

              <View style={[styles.recapRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="time" size={18} color={BRAND.gold} />
                <Text style={styles.recapLabel}>{t.stepMethodTitle} :</Text>
                <Text style={styles.recapValue} numberOfLines={1}>
                  {CALCULATION_METHODS.find((m) => m.key === method)?.label || method}
                </Text>
              </View>

              <View style={styles.recapDivider} />

              <View style={[styles.recapRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="compass" size={18} color={BRAND.gold} />
                <Text style={styles.recapLabel}>Boussole Qibla :</Text>
                <Text style={styles.recapValue}>Capteurs GNSS & WGS84 3D</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Sticky Action Button */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => {
            if (step < 4) {
              setStep(step + 1);
            } else {
              handleFinish();
            }
          }}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryBtnText}>
            {step === 4 ? t.startBtn : t.continue}
          </Text>
          <Ionicons
            name={isRTL ? 'arrow-back' : 'arrow-forward'}
            size={18}
            color={BRAND.bg}
            style={{ marginLeft: isRTL ? 0 : 8, marginRight: isRTL ? 8 : 0 }}
          />
        </TouchableOpacity>
      </View>

      {/* Language Selection Modal */}
      <Modal visible={langModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Langue / Language / اللغة</Text>

            {(['fr', 'en', 'ar'] as SupportedLanguage[]).map((code) => {
              const active = lang === code;
              return (
                <TouchableOpacity
                  key={code}
                  style={[styles.langOption, active && styles.langOptionActive]}
                  onPress={() => {
                    setLang(code);
                    setLangModalVisible(false);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.langOptionName, active && styles.langOptionNameActive]}>
                    {TRANSLATIONS[code].languageName}
                  </Text>
                  {active && <Ionicons name="checkmark-circle" size={20} color={BRAND.gold} />}
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setLangModalVisible(false)}
            >
              <Text style={styles.modalCloseText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  navBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: BRAND.creamSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navPlaceholder: {
    width: 38,
  },
  indicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BRAND.creamSubtle,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BRAND.border,
  },
  langPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: BRAND.cream,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  stepContainer: {
    alignItems: 'center',
    paddingTop: 16,
  },
  heroIconBox: {
    marginBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arabicGreeting: {
    fontSize: 27,
    fontWeight: '700',
    color: BRAND.cream,
    textAlign: 'center',
    lineHeight: 40,
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  greetingTranslation: {
    fontSize: 13.5,
    fontStyle: 'italic',
    color: BRAND.creamMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 26,
    paddingHorizontal: 12,
  },
  welcomeTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: -0.3,
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: BRAND.creamMuted,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 22,
    paddingHorizontal: 8,
  },
  // ── Sourate Al-'Asr card ──────────────────────────────────────────────
  surahCard: {
    width: '100%',
    backgroundColor: 'rgba(15, 77, 68, 0.6)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
    padding: 18,
    marginBottom: 20,
    gap: 10,
  },
  surahBadgeRow: {
    alignItems: 'center',
  },
  surahBadgePill: {
    backgroundColor: BRAND.goldMuted,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.5)',
  },
  surahBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: BRAND.gold,
    letterSpacing: 0.5,
  },
  surahArabic: {
    fontSize: 18,
    color: BRAND.cream,
    textAlign: 'center',
    lineHeight: 34,
    fontWeight: '600',
    writingDirection: 'rtl',
  },
  surahDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 2,
  },
  surahDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(242, 231, 210, 0.18)',
  },
  surahDividerDot: {
    fontSize: 10,
    color: BRAND.gold,
  },
  surahTranslation: {
    fontSize: 13,
    fontStyle: 'italic',
    color: BRAND.creamMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  surahReflection: {
    fontSize: 11.5,
    color: 'rgba(212, 175, 55, 0.75)',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 4,
  },
  // ─────────────────────────────────────────────────────────────────────
  featuresList: {
    width: '100%',
    gap: 12,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BRAND.creamSubtle,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BRAND.border,
  },
  featureIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  featureTextWrap: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: BRAND.cream,
    marginBottom: 3,
  },
  featureDesc: {
    fontSize: 12.5,
    color: BRAND.creamMuted,
    lineHeight: 18,
  },
  stepIconBox: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: BRAND.creamSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: BRAND.cream,
    textAlign: 'center',
    marginBottom: 8,
  },
  stepDesc: {
    fontSize: 13.5,
    color: BRAND.creamMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 12,
  },
  gpsActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BRAND.creamSubtle,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: BRAND.border,
    width: '100%',
    marginBottom: 18,
  },
  selectedActionBtn: {
    borderColor: BRAND.gold,
    backgroundColor: BRAND.goldMuted,
  },
  btnIconWrap: {
    marginRight: 14,
  },
  gpsBtnTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: BRAND.cream,
  },
  gpsBtnSub: {
    fontSize: 12,
    color: BRAND.gold,
    marginTop: 2,
  },
  orDividerText: {
    fontSize: 12,
    color: 'rgba(242, 231, 210, 0.45)',
    marginVertical: 12,
    letterSpacing: 1,
  },
  citiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    width: '100%',
    justifyContent: 'center',
  },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BRAND.creamSubtle,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BRAND.border,
  },
  cityChipSelected: {
    backgroundColor: BRAND.gold,
    borderColor: BRAND.gold,
  },
  cityFlag: {
    fontSize: 16,
    marginRight: 6,
  },
  cityName: {
    fontSize: 13,
    fontWeight: '600',
    color: BRAND.cream,
  },
  cityNameSelected: {
    color: '#0F4D44',
    fontWeight: '800',
  },
  optionsList: {
    width: '100%',
    gap: 10,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BRAND.creamSubtle,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BRAND.border,
  },
  optionCardSelected: {
    borderColor: BRAND.gold,
    backgroundColor: BRAND.goldMuted,
  },
  optionRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: BRAND.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  optionRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: BRAND.gold,
  },
  optionTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: BRAND.cream,
    marginBottom: 2,
  },
  optionTitleSelected: {
    color: BRAND.gold,
  },
  optionDesc: {
    fontSize: 12,
    color: BRAND.creamMuted,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  sectionHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: BRAND.cream,
  },
  sectionHeaderSub: {
    fontSize: 12,
    color: BRAND.creamMuted,
    marginBottom: 10,
    lineHeight: 17,
  },
  cardHeaderWithCheck: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  autoMethodCard: {
    width: '100%',
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: BRAND.gold,
    padding: 14,
    gap: 4,
  },
  autoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  autoBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: BRAND.gold,
  },
  autoMethodTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: BRAND.cream,
  },
  autoMethodSub: {
    fontSize: 12,
    color: BRAND.creamMuted,
    lineHeight: 17,
  },
  customMethodToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BRAND.border,
    backgroundColor: BRAND.creamSubtle,
    marginTop: 8,
  },
  customMethodToggleText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: BRAND.creamMuted,
  },
  madhabRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  madhabCard: {
    flex: 1,
    backgroundColor: BRAND.creamSubtle,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BRAND.border,
  },
  madhabCardSelected: {
    borderColor: BRAND.gold,
    backgroundColor: BRAND.goldMuted,
  },
  madhabName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: BRAND.cream,
    marginBottom: 4,
  },
  madhabNameSelected: {
    color: BRAND.gold,
  },
  madhabDesc: {
    fontSize: 11.5,
    color: BRAND.creamMuted,
    lineHeight: 16,
  },
  recapCard: {
    width: '100%',
    backgroundColor: BRAND.creamSubtle,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: BRAND.border,
  },
  recapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  recapLabel: {
    fontSize: 13,
    color: BRAND.creamMuted,
    marginLeft: 8,
    marginRight: 6,
  },
  recapValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: BRAND.cream,
  },
  recapDivider: {
    height: 1,
    backgroundColor: BRAND.border,
  },
  bottomBar: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: BRAND.border,
    backgroundColor: BRAND.bg,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BRAND.cream,
    paddingVertical: 16,
    borderRadius: 22,
    shadowColor: BRAND.cream,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: BRAND.bg,
    letterSpacing: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    backgroundColor: BRAND.bg,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: BRAND.border,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: BRAND.cream,
    textAlign: 'center',
    marginBottom: 16,
  },
  langOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: BRAND.creamSubtle,
    marginBottom: 8,
  },
  langOptionActive: {
    backgroundColor: BRAND.goldMuted,
    borderWidth: 1,
    borderColor: BRAND.gold,
  },
  langOptionName: {
    fontSize: 15,
    fontWeight: '700',
    color: BRAND.cream,
  },
  langOptionNameActive: {
    color: BRAND.gold,
  },
  modalCloseBtn: {
    marginTop: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 14,
    color: BRAND.creamMuted,
  },
});
