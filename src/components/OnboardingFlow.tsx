import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';

import { useTheme } from '../theme/ThemeContext';
import { AstroLottie } from './AstroLottie';
import { WeatherLottieIcon } from './WeatherLottieIcon';
import {
  AppSettings,
  PREDEFINED_CITIES,
  CALCULATION_METHODS,
  CalculationMethodKey,
  MadhabKey,
  ThemeModeKey,
} from '../lib/settingsService';


const MADHAB_OPTIONS: { key: MadhabKey; name: string; desc: string }[] = [
  { key: 'shafi', name: 'Standard (Chafi\'i, Maliki, Hanbali)', desc: 'Ombre égale à 1x la taille de l\'objet (majorité des pays)' },
  { key: 'hanafi', name: 'Hanafi', desc: 'Ombre égale à 2x la taille de l\'objet (Turquie, Asie du Sud)' },
];

interface OnboardingFlowProps {
  initialSettings: AppSettings;
  onComplete: (updated: Partial<AppSettings>) => void;
}

export function OnboardingFlow({ initialSettings, onComplete }: OnboardingFlowProps) {
  const { theme, isDark } = useTheme();
  const [step, setStep] = useState<number>(1);
  const [detectingGps, setDetectingGps] = useState<boolean>(false);
  const [detectedCityName, setDetectedCityName] = useState<string | null>(null);

  // Local state for onboarding selections
  const [selectedCity, setSelectedCity] = useState(initialSettings.selectedCity);
  const [locationMode, setLocationMode] = useState<'gps' | 'city'>(initialSettings.locationMode);
  const [method, setMethod] = useState<CalculationMethodKey>(initialSettings.calculationMethod);
  const [madhab, setMadhab] = useState<MadhabKey>(initialSettings.madhab);
  const [themeMode, setThemeMode] = useState<ThemeModeKey>(initialSettings.themeMode);

  const handleDetectGps = async () => {
    setDetectingGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        let name = 'Position Détectée';
        try {
          const [geo] = await Location.reverseGeocodeAsync({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          });
          if (geo?.city) name = geo.city;
        } catch (e) {}
        setDetectedCityName(name);
        setLocationMode('gps');
      }
    } catch (e) {
      console.log('GPS detection error:', e);
    } finally {
      setDetectingGps(false);
    };
  };

  const handleFinish = () => {
    onComplete({
      locationMode,
      selectedCity,
      calculationMethod: method,
      madhab,
      themeMode,
      hasCompletedOnboarding: true,
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={theme.bg} />

      {/* Top Header with Progress Indicator */}
      <View style={styles.topBar}>
        {step > 1 ? (
          <TouchableOpacity style={styles.backBtn} onPress={() => setStep(step - 1)}>
            <Ionicons name="arrow-back" size={22} color={theme.textPrimary} />
          </TouchableOpacity>
        ) : (
          <View style={styles.backPlaceholder} />
        )}

        <View style={styles.indicatorRow}>
          {[1, 2, 3, 4].map((s) => (
            <View
              key={s}
              style={[
                styles.dot,
                { backgroundColor: theme.cardBorder },
                s === step && { backgroundColor: theme.emerald, width: 24 },
                s < step && { backgroundColor: theme.emeraldLight },
              ]}
            />
          ))}
        </View>

        <TouchableOpacity style={styles.skipBtn} onPress={handleFinish}>
          <Text style={[styles.skipText, { color: theme.textMuted }]}>Passer</Text>
        </TouchableOpacity>
      </View>

      {/* Step Content */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── STEP 1: Bienvenue ── */}
        {step === 1 && (
          <View style={styles.stepContainer}>
            <View style={styles.lottieWrap}>
              <AstroLottie name="clear-day" size={110} isDark={isDark} />
            </View>

            <Text style={[styles.arabicCalligraphy, { color: theme.gold }]}>وَالْعَصْرِ</Text>
            <Text style={[styles.mainTitle, { color: theme.textPrimary }]}>Bienvenue sur Wal-asr</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Une harmonie parfaite entre mécanique céleste en temps réel, prières canoniques et prévisions météo.
            </Text>

            <View style={styles.featureGrid}>
              <View style={[styles.featureCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                <View style={[styles.featureIconBubble, { backgroundColor: theme.emeraldMuted }]}>
                  <Ionicons name="compass" size={20} color={theme.emerald} />
                </View>
                <View style={styles.featureTextWrap}>
                  <Text style={[styles.featureTitle, { color: theme.textPrimary }]}>100% Hors-Ligne & Précis</Text>
                  <Text style={[styles.featureDesc, { color: theme.textMuted }]}>Calculs mathématiques purs sans dépendre d'un serveur tiers.</Text>
                </View>
              </View>

              <View style={[styles.featureCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                <View style={[styles.featureIconBubble, { backgroundColor: theme.goldMuted }]}>
                  <Feather name="shield" size={18} color={theme.gold} />
                </View>
                <View style={styles.featureTextWrap}>
                  <Text style={[styles.featureTitle, { color: theme.textPrimary }]}>Privé & Sans Publicité</Text>
                  <Text style={[styles.featureDesc, { color: theme.textMuted }]}>Aucune collecte, aucune donnée personnelle requise.</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* ── STEP 2: Localisation ── */}
        {step === 2 && (
          <View style={styles.stepContainer}>
            <View style={[styles.stepIconBubble, { backgroundColor: theme.emeraldMuted }]}>
              <Ionicons name="location" size={32} color={theme.emerald} />
            </View>
            <Text style={[styles.mainTitle, { color: theme.textPrimary }]}>Votre Position</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Wal-asr calcule la position exacte du soleil et de la lune pour vos coordonnées géographiques.
            </Text>

            <TouchableOpacity
              style={[styles.gpsActionBtn, { backgroundColor: theme.emerald, borderColor: theme.emeraldLight }]}
              onPress={handleDetectGps}
              disabled={detectingGps}
              activeOpacity={0.8}
            >
              {detectingGps ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="navigate" size={18} color="#FFFFFF" />
                  <Text style={styles.gpsActionText}>
                    {detectedCityName ? `GPS Activé : ${detectedCityName}` : 'Détecter ma position automatiquement'}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <Text style={[styles.sectionDividerText, { color: theme.textMuted }]}>OU CHOISIR UNE VILLE</Text>

            <View style={styles.cityChipsGrid}>
              {PREDEFINED_CITIES.slice(0, 10).map((c) => {
                const isSelected = selectedCity.id === c.id && locationMode === 'city';
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[
                      styles.cityChip,
                      { backgroundColor: theme.card, borderColor: theme.cardBorder },
                      isSelected && { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald },
                    ]}
                    onPress={() => {
                      setSelectedCity(c);
                      setLocationMode('city');
                    }}
                  >
                    <Text style={styles.cityFlag}>{c.flag}</Text>
                    <Text
                      style={[
                        styles.cityChipName,
                        { color: theme.textPrimary },
                        isSelected && { color: theme.emerald, fontWeight: '800' },
                      ]}
                    >
                      {c.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* ── STEP 3: Méthode & Madhhab ── */}
        {step === 3 && (
          <View style={styles.stepContainer}>
            <View style={[styles.stepIconBubble, { backgroundColor: theme.goldMuted }]}>
              <Feather name="book-open" size={28} color={theme.gold} />
            </View>
            <Text style={[styles.mainTitle, { color: theme.textPrimary }]}>Convention de Calcul</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Choisissez l'autorité de calcul reconnue dans votre région.
            </Text>

            <View style={styles.methodList}>
              {CALCULATION_METHODS.slice(0, 4).map((m) => {
                const isSelected = method === m.key;
                return (
                  <TouchableOpacity
                    key={m.key}
                    style={[
                      styles.methodRowCard,
                      { backgroundColor: theme.card, borderColor: theme.cardBorder },
                      isSelected && { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald },
                    ]}
                    onPress={() => setMethod(m.key)}
                  >
                    <View style={styles.methodCardLeft}>
                      <Text style={[styles.methodCardTitle, { color: theme.textPrimary }]}>{m.label}</Text>
                      <Text style={[styles.methodCardDesc, { color: theme.textMuted }]}>{m.description}</Text>
                    </View>
                    {isSelected && <Ionicons name="checkmark-circle" size={22} color={theme.emerald} />}
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.sectionDividerText, { color: theme.textMuted, marginTop: 16 }]}>MADHHAB (HORAIRE DU ASR)</Text>

            <View style={styles.madhabRow}>
              {MADHAB_OPTIONS.map((opt) => {
                const isSelected = madhab === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.madhabBtn,
                      { backgroundColor: theme.card, borderColor: theme.cardBorder },
                      isSelected && { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald },
                    ]}
                    onPress={() => setMadhab(opt.key)}
                  >
                    <Text style={[styles.madhabName, { color: theme.textPrimary }, isSelected && { color: theme.emerald, fontWeight: '800' }]}>
                      {opt.name}
                    </Text>
                    <Text style={[styles.madhabDesc, { color: theme.textMuted }]}>{opt.desc}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* ── STEP 4: Thème Visuel ── */}
        {step === 4 && (
          <View style={styles.stepContainer}>
            <View style={[styles.stepIconBubble, { backgroundColor: theme.emeraldMuted }]}>
              <Ionicons name="color-palette" size={30} color={theme.emerald} />
            </View>
            <Text style={[styles.mainTitle, { color: theme.textPrimary }]}>Ambiance Visuelle</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Sélectionnez la palette qui vous accompagnera au quotidien.
            </Text>

            <View style={styles.themeOptionsGrid}>
              {[
                {
                  key: 'dark',
                  title: 'Ardoise & Émeraude (Nuit)',
                  desc: 'Ardoise sombre céleste, émeraude relevé et touches dorées.',
                  icon: 'moon',
                },
                {
                  key: 'light',
                  title: 'Papier Chaud (Jour)',
                  desc: 'Papier noble, émeraude profond et contraste maximal.',
                  icon: 'sunny',
                },
                {
                  key: 'auto',
                  title: 'Automatique (Système)',
                  desc: "S'adapte dynamiquement selon les réglages de votre téléphone.",
                  icon: 'contrast',
                },
              ].map((t) => {
                const isSelected = themeMode === t.key;
                return (
                  <TouchableOpacity
                    key={t.key}
                    style={[
                      styles.themeCard,
                      { backgroundColor: theme.card, borderColor: theme.cardBorder },
                      isSelected && { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald },
                    ]}
                    onPress={() => setThemeMode(t.key as ThemeModeKey)}
                  >
                    <View style={styles.themeCardLeft}>
                      <Ionicons name={t.icon as any} size={22} color={isSelected ? theme.emerald : theme.textSecondary} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.themeCardTitle, { color: theme.textPrimary }]}>{t.title}</Text>
                        <Text style={[styles.themeCardDesc, { color: theme.textMuted }]}>{t.desc}</Text>
                      </View>
                    </View>
                    {isSelected && <Ionicons name="radio-button-on" size={20} color={theme.emerald} />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Action Button */}
      <View style={[styles.bottomBar, { backgroundColor: theme.bg, borderTopColor: theme.cardBorder }]}>
        {step < 4 ? (
          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: theme.emerald }]}
            onPress={() => setStep(step + 1)}
            activeOpacity={0.85}
          >
            <Text style={styles.nextBtnText}>Continuer</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: theme.emerald }]}
            onPress={handleFinish}
            activeOpacity={0.85}
          >
            <Text style={styles.nextBtnText}>Commencer l'expérience</Text>
            <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPlaceholder: {
    width: 36,
  },
  indicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  skipBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  skipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  stepContainer: {
    alignItems: 'center',
    paddingTop: 16,
  },
  lottieWrap: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  stepIconBubble: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  arabicCalligraphy: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 4,
  },
  mainTitle: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
    paddingHorizontal: 12,
  },
  featureGrid: {
    width: '100%',
    gap: 12,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  featureIconBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTextWrap: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  featureDesc: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  gpsActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 8,
    borderWidth: 1,
    marginBottom: 20,
  },
  gpsActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  sectionDividerText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 12,
    alignSelf: 'flex-start',
  },
  cityChipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    width: '100%',
  },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  cityFlag: {
    fontSize: 14,
  },
  cityChipName: {
    fontSize: 12,
    fontWeight: '600',
  },
  methodList: {
    width: '100%',
    gap: 10,
  },
  methodRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  methodCardLeft: {
    flex: 1,
    paddingRight: 10,
  },
  methodCardTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  methodCardDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  madhabRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  madhabBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  madhabName: {
    fontSize: 13,
    fontWeight: '700',
  },
  madhabDesc: {
    fontSize: 10,
    marginTop: 2,
    textAlign: 'center',
  },
  themeOptionsGrid: {
    width: '100%',
    gap: 10,
  },
  themeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  themeCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  themeCardTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  themeCardDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  bottomBar: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 8,
  },
  nextBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
