import { ThemeColors } from '../theme/colors';
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { formatHighPrecisionCoordinates } from '../lib/astronomyMetrics';
import {
  AppSettings,
  CityConfig,
  PREDEFINED_CITIES,
  CALCULATION_METHODS,
  HIGH_LATITUDE_RULES,
  POLAR_CIRCLE_RESOLUTIONS,
  CalculationMethodKey,
  MadhabKey,
  HighLatitudeRuleKey,
  PolarCircleResolutionKey,
} from '../lib/settingsService';

export interface GpsDetails {
  latitude: number;
  longitude: number;
  altitude: number | null;
  accuracy: number | null;
  heading: number | null;
  speed: number | null;
  cityName: string;
  district?: string;
  region?: string;
  country?: string;
  formattedAddress?: string;
  timestamp: number;
}

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSaveSettings: (newSettings: Partial<AppSettings>) => void;
  onRequestGpsLocation: () => Promise<void> | void;
  gpsDetails?: GpsDetails | null;
  isLocating?: boolean;
  gpsError?: string | null;
}

type TabType = 'location' | 'prayer' | 'audio' | 'theme' | 'about';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  onClose,
  settings,
  onSaveSettings,
  onRequestGpsLocation,
  gpsDetails,
  isLocating = false,
  gpsError = null,
}) => {
  const { theme: colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);
  const [activeTab, setActiveTab] = useState<TabType>('location');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Local state for draft settings
  const [localSettings, setLocalSettings] = useState<AppSettings>(settings);

  // Sync with prop when opened
  React.useEffect(() => {
    setLocalSettings(settings);
  }, [visible, settings]);

  const filteredCities = PREDEFINED_CITIES.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.country.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelectTheme = (theme: AppSettings['themeMode']) => {
    const updated: AppSettings = {
      ...localSettings,
      themeMode: theme,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };
  const handleSelectCity = (city: CityConfig) => {
    const updated: AppSettings = {
      ...localSettings,
      locationMode: 'city',
      selectedCity: city,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const handleToggleGps = () => {
    const updated: AppSettings = {
      ...localSettings,
      locationMode: 'gps',
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
    onRequestGpsLocation();
  };

  const handleSelectMethod = (key: CalculationMethodKey) => {
    const updated: AppSettings = {
      ...localSettings,
      calculationMethod: key,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const handleSelectMadhab = (madhab: MadhabKey) => {
    const updated: AppSettings = {
      ...localSettings,
      madhab,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const handleSelectHighLat = (rule: HighLatitudeRuleKey) => {
    const updated: AppSettings = {
      ...localSettings,
      highLatitudeRule: rule,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const handleSelectPolar = (res: PolarCircleResolutionKey) => {
    const updated: AppSettings = {
      ...localSettings,
      polarCircleResolution: res,
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const adjustOffset = (prayerKey: keyof AppSettings['offsets'], delta: number) => {
    const currentVal = localSettings.offsets[prayerKey] || 0;
    const newVal = Math.max(-30, Math.min(30, currentVal + delta));
    const updated: AppSettings = {
      ...localSettings,
      offsets: {
        ...localSettings.offsets,
        [prayerKey]: newVal,
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const toggleAdhanPrayer = (prayerKey: keyof AppSettings['adhanAudio']) => {
    if (typeof localSettings.adhanAudio[prayerKey] !== 'boolean') return;
    const updated: AppSettings = {
      ...localSettings,
      adhanAudio: {
        ...localSettings.adhanAudio,
        [prayerKey]: !localSettings.adhanAudio[prayerKey],
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  const setSoundType = (type: AppSettings['adhanAudio']['soundType']) => {
    const updated: AppSettings = {
      ...localSettings,
      adhanAudio: {
        ...localSettings.adhanAudio,
        soundType: type,
      },
    };
    setLocalSettings(updated);
    onSaveSettings(updated);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={[styles.modalOverlay, { backgroundColor: colors.modalOverlay }]}>
        <View style={[styles.modalContainer, { backgroundColor: colors.bgSecondary, borderColor: colors.emerald }]}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#0F172A' }]}>Paramètres & Calculs</Text>
              <Text style={[styles.headerSubtitle, { color: isDark ? '#94A3B8' : '#64748B' }]}>Horaires de prière & Préférences</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color={isDark ? colors.textPrimary : colors.emerald} />
            </TouchableOpacity>
          </View>

          {/* Navigation Tabs - 5 Simultaneous Visible Tabs */}
          <View style={[styles.tabBar, { borderBottomColor: isDark ? '#1F293D' : '#E2E8F0' }]}>
            <TouchableOpacity
              style={[styles.tabItem, activeTab === 'location' && styles.tabItemActive]}
              onPress={() => setActiveTab('location')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="location-outline"
                size={16}
                color={activeTab === 'location' ? colors.emerald : colors.textSecondary}
              />
              <Text
                style={[
                  styles.tabLabel,
                  activeTab === 'location' && styles.tabLabelActive,
                ]}
                numberOfLines={1}
              >
                Lieu
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabItem, activeTab === 'prayer' && styles.tabItemActive]}
              onPress={() => setActiveTab('prayer')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="time-outline"
                size={16}
                color={activeTab === 'prayer' ? colors.emerald : colors.textSecondary}
              />
              <Text
                style={[
                  styles.tabLabel,
                  activeTab === 'prayer' && styles.tabLabelActive,
                ]}
                numberOfLines={1}
              >
                Prières
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabItem, activeTab === 'theme' && styles.tabItemActive]}
              onPress={() => setActiveTab('theme')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="color-palette-outline"
                size={16}
                color={activeTab === 'theme' ? colors.emerald : colors.textSecondary}
              />
              <Text
                style={[
                  styles.tabLabel,
                  activeTab === 'theme' && styles.tabLabelActive,
                ]}
                numberOfLines={1}
              >
                Thème
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabItem, activeTab === 'audio' && styles.tabItemActive]}
              onPress={() => setActiveTab('audio')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="volume-high-outline"
                size={16}
                color={activeTab === 'audio' ? colors.emerald : colors.textSecondary}
              />
              <Text
                style={[
                  styles.tabLabel,
                  activeTab === 'audio' && styles.tabLabelActive,
                ]}
                numberOfLines={1}
              >
                Sons
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabItem, activeTab === 'about' && styles.tabItemActive]}
              onPress={() => setActiveTab('about')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="information-circle-outline"
                size={16}
                color={activeTab === 'about' ? colors.emerald : colors.textSecondary}
              />
              <Text
                style={[
                  styles.tabLabel,
                  activeTab === 'about' && styles.tabLabelActive,
                ]}
                numberOfLines={1}
              >
                À propos
              </Text>
            </TouchableOpacity>
          </View>

          {/* Content Body */}
          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* TAB 1: LOCATION */}
            {activeTab === 'location' && (
              <View style={styles.tabContent}>
                {/* GPS Auto & High-Precision Telemetry Card */}
                <View
                  style={[
                    styles.gpsCard,
                    localSettings.locationMode === 'gps' && styles.gpsCardActive,
                  ]}
                >
                  <TouchableOpacity
                    style={styles.gpsCardHeader}
                    onPress={handleToggleGps}
                    activeOpacity={0.8}
                  >
                    <View style={styles.gpsLeft}>
                      <View style={styles.gpsIconCircle}>
                        <Ionicons name="navigate" size={20} color={colors.emerald} />
                      </View>
                      <View style={{ flex: 1, flexShrink: 1 }}>
                        <Text style={styles.gpsTitle} numberOfLines={1}>Localisation GPS ultra-précise</Text>
                        <Text style={styles.gpsSubtitle}>Capteurs GNSS & satellites actifs</Text>
                      </View>
                    </View>
                    {localSettings.locationMode === 'gps' && (
                      <View style={styles.activeBadge}>
                        <Text style={styles.activeBadgeText}>Actif</Text>
                      </View>
                    )}
                  </TouchableOpacity>

                  {/* High Precision Telemetry Details when GPS is active */}
                  {localSettings.locationMode === 'gps' && (
                    <View style={styles.gpsDetailsContainer}>
                      <View style={styles.gpsDivider} />

                      {isLocating && !gpsDetails ? (
                        <View style={styles.gpsLoadingBox}>
                          <Ionicons name="sync" size={20} color={colors.emerald} />
                          <Text style={styles.gpsLoadingText}>
                            Acquisition des signaux satellites GNSS en cours...
                          </Text>
                        </View>
                      ) : gpsError ? (
                        <View style={styles.gpsErrorBox}>
                          <Ionicons name="warning-outline" size={18} color="#F87171" />
                          <Text style={styles.gpsErrorText}>{gpsError}</Text>
                        </View>
                      ) : gpsDetails ? (
                        <>
                          {/* Resolved City & Neighborhood */}
                          <View style={styles.gpsLocationRow}>
                            <Ionicons name="location" size={15} color={colors.emerald} />
                            <Text style={styles.gpsLocationText} numberOfLines={1}>
                              {gpsDetails.formattedAddress || gpsDetails.cityName}
                            </Text>
                          </View>

                          {/* 2-Column Telemetry Grid with REAL hardware values */}
                          <View style={styles.gpsTelemetryGrid}>
                            {/* Latitude */}
                            <View style={styles.gpsTelemetryCell}>
                              <Text style={styles.gpsTelemetryLabel}>Latitude</Text>
                              <Text style={styles.gpsTelemetryValue}>
                                {gpsDetails.latitude.toFixed(6)}°
                              </Text>
                            </View>

                            {/* Longitude */}
                            <View style={styles.gpsTelemetryCell}>
                              <Text style={styles.gpsTelemetryLabel}>Longitude</Text>
                              <Text style={styles.gpsTelemetryValue}>
                                {gpsDetails.longitude.toFixed(6)}°
                              </Text>
                            </View>

                            {/* Précision Satellite */}
                            <View style={styles.gpsTelemetryCell}>
                              <Text style={styles.gpsTelemetryLabel}>Précision GNSS</Text>
                              <View style={styles.gpsAccuracyRow}>
                                <View style={[styles.gpsAccuracyDot, { backgroundColor: gpsDetails.accuracy && gpsDetails.accuracy <= 10 ? '#34D399' : '#FBBF24' }]} />
                                <Text style={styles.gpsTelemetryValueEmerald}>
                                  {gpsDetails.accuracy != null ? `±${gpsDetails.accuracy} m` : 'Satellite actif'}
                                </Text>
                              </View>
                            </View>

                            {/* Altitude */}
                            <View style={styles.gpsTelemetryCell}>
                              <Text style={styles.gpsTelemetryLabel}>Altitude</Text>
                              <Text style={styles.gpsTelemetryValue}>
                                {gpsDetails.altitude != null ? `${gpsDetails.altitude} m` : 'Calcul en cours'}
                              </Text>
                            </View>
                          </View>

                          {/* DMS Coordinates */}
                          <View style={styles.gpsDmsRow}>
                            <Ionicons name="compass-outline" size={13} color={colors.emerald} />
                            <Text style={styles.gpsDmsText}>
                              {formatHighPrecisionCoordinates(gpsDetails.latitude, gpsDetails.longitude)}
                            </Text>
                          </View>
                        </>
                      ) : (
                        <View style={styles.gpsPendingBox}>
                          <Text style={styles.gpsPendingText}>
                            Appuyez ci-dessous pour capturer vos coordonnées satellites précises.
                          </Text>
                        </View>
                      )}

                      {/* Refresh Position Button */}
                      <TouchableOpacity
                        style={[styles.gpsRefreshBtn, isLocating && { opacity: 0.7 }]}
                        onPress={onRequestGpsLocation}
                        disabled={isLocating}
                      >
                        <Ionicons
                          name="refresh"
                          size={15}
                          color="#FFFFFF"
                        />
                        <Text style={styles.gpsRefreshText}>
                          {isLocating ? 'Acquisition satellite...' : 'Actualiser ma position précise'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

                <Text style={styles.sectionTitle}>Ou choisir une ville dans le monde</Text>

                {/* City Search Bar */}
                <View style={styles.searchBar}>
                  <Ionicons name="search" size={18} color={colors.textMuted} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Rechercher une ville, un pays..."
                    placeholderTextColor={colors.textMuted}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                      <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Cities List */}
                <View style={styles.citiesContainer}>
                  {filteredCities.map((city) => {
                    const isSelected =
                      localSettings.locationMode === 'city' &&
                      localSettings.selectedCity.id === city.id;
                    return (
                      <TouchableOpacity
                        key={city.id}
                        style={[styles.cityRow, isSelected && styles.cityRowSelected]}
                        onPress={() => handleSelectCity(city)}
                      >
                        <View style={styles.cityLeft}>
                          <Text style={styles.cityFlag}>{city.flag}</Text>
                          <View>
                            <Text style={styles.cityName}>{city.name}</Text>
                            <Text style={styles.cityCountry}>{city.country}</Text>
                          </View>
                        </View>
                        {isSelected && (
                          <Ionicons name="checkmark-circle" size={22} color={colors.emerald} />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* TAB 2: PRAYER CALCULATIONS */}
            {activeTab === 'prayer' && (
              <View style={styles.tabContent}>
                {/* Method selector */}
                <Text style={styles.sectionTitle}>Méthode de calcul astronomique</Text>
                <View style={styles.methodsContainer}>
                  {CALCULATION_METHODS.map((m) => {
                    const isSelected = localSettings.calculationMethod === m.key;
                    return (
                      <TouchableOpacity
                        key={m.key}
                        style={[
    styles.methodCard,
    {
      backgroundColor: isSelected
        ? colors.emeraldMuted
        : (isDark ? '#182032' : '#F8FAFC'),
      borderColor: isSelected ? colors.emerald : colors.border,
    },
  ]}
                        onPress={() => handleSelectMethod(m.key)}
                      >
                        <View style={styles.methodHeader}>
                          <Text style={styles.methodLabel}>{m.label}</Text>
                          {isSelected && (
                            <Ionicons name="radio-button-on" size={18} color={colors.emerald} />
                          )}
                        </View>
                        <Text style={styles.methodDesc}>{m.description}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Asr Madhab */}
                <Text style={styles.sectionTitle}>Jurisprudence du Asr (Madhab)</Text>
                <View style={styles.madhabToggleRow}>
                  <TouchableOpacity
                    style={[
                      styles.madhabBtn,
                      localSettings.madhab === 'shafi' && styles.madhabBtnActive,
                    ]}
                    onPress={() => handleSelectMadhab('shafi')}
                  >
                    <Text
                      style={[
                        styles.madhabBtnText,
                        localSettings.madhab === 'shafi' && styles.madhabBtnTextActive,
                      ]}
                    >
                      Standard (Chaféite, Malikite, Hanbalite)
                    </Text>
                    <Text style={styles.madhabSubtext}>Ombre = 1x</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.madhabBtn,
                      localSettings.madhab === 'hanafi' && styles.madhabBtnActive,
                    ]}
                    onPress={() => handleSelectMadhab('hanafi')}
                  >
                    <Text
                      style={[
                        styles.madhabBtnText,
                        localSettings.madhab === 'hanafi' && styles.madhabBtnTextActive,
                      ]}
                    >
                      Hanafite
                    </Text>
                    <Text style={styles.madhabSubtext}>Ombre = 2x</Text>
                  </TouchableOpacity>
                </View>

                {/* High Latitude Rule */}
                <Text style={styles.sectionTitle}>Règle des Hautes Latitudes (HighLatitudeRule)</Text>
                <Text style={styles.sectionHelp}>
                  Pour les latitudes élevées en été (Scandinavie, UK, Canada) où la nuit noire ne tombe jamais.
                </Text>
                <View style={styles.methodsContainer}>
                  {HIGH_LATITUDE_RULES.map((r) => {
                    const isSelected = localSettings.highLatitudeRule === r.key;
                    return (
                      <TouchableOpacity
                        key={r.key}
                        style={[
    styles.methodCard,
    {
      backgroundColor: isSelected
        ? (isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(217, 119, 6, 0.12)')
        : (isDark ? '#182032' : '#F8FAFC'),
      borderColor: isSelected ? colors.emerald : (isDark ? '#1F293D' : '#E2E8F0'),
    },
  ]}
                        onPress={() => handleSelectHighLat(r.key)}
                      >
                        <View style={styles.methodHeader}>
                          <Text style={styles.methodLabel}>{r.label}</Text>
                          {isSelected && (
                            <Ionicons name="radio-button-on" size={18} color={colors.emerald} />
                          )}
                        </View>
                        <Text style={styles.methodDesc}>{r.description}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Polar Circle Resolution */}
                <Text style={styles.sectionTitle}>Résolution Cercle Polaire (PolarCircleResolution)</Text>
                <Text style={styles.sectionHelp}>
                  Gestion du soleil de minuit et de la nuit polaire au-delà de 65°N/S.
                </Text>
                <View style={styles.methodsContainer}>
                  {POLAR_CIRCLE_RESOLUTIONS.map((p) => {
                    const isSelected = localSettings.polarCircleResolution === p.key;
                    return (
                      <TouchableOpacity
                        key={p.key}
                        style={[
    styles.methodCard,
    {
      backgroundColor: isSelected
        ? (isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(217, 119, 6, 0.12)')
        : (isDark ? '#182032' : '#F8FAFC'),
      borderColor: isSelected ? colors.emerald : (isDark ? '#1F293D' : '#E2E8F0'),
    },
  ]}
                        onPress={() => handleSelectPolar(p.key)}
                      >
                        <View style={styles.methodHeader}>
                          <Text style={styles.methodLabel}>{p.label}</Text>
                          {isSelected && (
                            <Ionicons name="radio-button-on" size={18} color={colors.emerald} />
                          )}
                        </View>
                        <Text style={styles.methodDesc}>{p.description}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Minute Offsets calibration */}
                <Text style={styles.sectionTitle}>
                  Calibrage des minutes (Mosquée locale)
                </Text>
                <Text style={styles.sectionHelp}>
                  Ajustez les horaires (+/- minutes) pour concorder avec l'horloge de votre mosquée.
                </Text>

                <View style={styles.offsetsContainer}>
                  {[
                    { key: 'fajr', label: 'Fajr' },
                    { key: 'sunrise', label: 'Chourouq' },
                    { key: 'dhuhr', label: 'Dhouhr' },
                    { key: 'asr', label: 'Asr' },
                    { key: 'maghrib', label: 'Maghrib' },
                    { key: 'isha', label: 'Icha' },
                  ].map((p) => {
                    const offsetVal =
                      localSettings.offsets[p.key as keyof AppSettings['offsets']] || 0;
                    return (
                      <View key={p.key} style={styles.offsetRow}>
                        <Text style={styles.offsetLabel}>{p.label}</Text>
                        <View style={styles.offsetControls}>
                          <TouchableOpacity
                            style={styles.offsetBtn}
                            onPress={() =>
                              adjustOffset(p.key as keyof AppSettings['offsets'], -1)
                            }
                          >
                            <Ionicons name="remove" size={16} color={colors.textPrimary} />
                          </TouchableOpacity>
                          <Text style={styles.offsetValue}>
                            {offsetVal > 0 ? `+${offsetVal}` : offsetVal} min
                          </Text>
                          <TouchableOpacity
                            style={styles.offsetBtn}
                            onPress={() =>
                              adjustOffset(p.key as keyof AppSettings['offsets'], 1)
                            }
                          >
                            <Ionicons name="add" size={16} color={colors.textPrimary} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* TAB 4: THEME / APPEARANCE */}
            {activeTab === 'theme' && (
              <View style={styles.tabContent}>
                <Text style={styles.sectionTitle}>Apparence & Thème Visuel</Text>
                <Text style={styles.sectionHelp}>
                  Choisissez entre le mode sombre céleste, le mode clair haute visibilité, ou laissez l'application s'adapter automatiquement à votre système.
                </Text>

                <View style={styles.methodsContainer}>
                  {[
                    {
                      key: 'auto',
                      icon: 'contrast-outline',
                      label: 'Automatique (Système)',
                      sub: 'Bascule automatiquement selon le réglage de votre téléphone Android',
                    },
                    {
                      key: 'dark',
                      icon: 'moon-outline',
                      label: 'Mode Sombre (Céleste)',
                      sub: 'Noir profond, tons or et indigo, idéal pour la nuit et préserver la batterie',
                    },
                    {
                      key: 'light',
                      icon: 'sunny-outline',
                      label: 'Mode Clair (Journée)',
                      sub: 'Fond épuré, contraste élevé, idéal pour la lecture sous le soleil',
                    },
                  ].map((t) => {
                    const isSelected = localSettings.themeMode === t.key;
                    return (
                      <TouchableOpacity
                        key={t.key}
                        style={[
                          styles.methodCard,
                          {
                            backgroundColor: isSelected
                              ? colors.emeraldMuted
                              : colors.bgCard,
                            borderColor: isSelected ? colors.emerald : colors.border,
                          },
                        ]}
                        onPress={() => handleSelectTheme(t.key as any)}
                      >
                        <View style={styles.methodHeader}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                            <Ionicons
                              name={t.icon as any}
                              size={20}
                              color={isSelected ? colors.emerald : colors.textSecondary}
                            />
                            <Text style={[styles.methodLabel, { color: isSelected ? (isDark ? colors.emeraldLight : colors.emerald) : colors.textPrimary }]}>{t.label}</Text>
                          </View>
                          {isSelected && (
                            <Ionicons name="radio-button-on" size={18} color={colors.emerald} />
                          )}
                        </View>
                        <Text style={[styles.methodDesc, { color: isSelected ? (isDark ? colors.emeraldLight : colors.emerald) : colors.textSecondary }]}>{t.sub}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* TAB 3: AUDIO & ADHAN */}
            {activeTab === 'audio' && (
              <View style={styles.tabContent}>
                <Text style={styles.sectionTitle}>Sonneries de l'Adhan par Prière</Text>
                <View style={styles.adhanTogglesCard}>
                  {[
                    { key: 'fajr', label: 'Adhan du Fajr', sub: 'Avertissement de l\'aube' },
                    { key: 'dhuhr', label: 'Adhan du Dhouhr', sub: 'Midi solaire' },
                    { key: 'asr', label: 'Adhan du Asr', sub: 'Après-midi' },
                    { key: 'maghrib', label: 'Adhan du Maghrib', sub: 'Coucher du soleil' },
                    { key: 'isha', label: 'Adhan de l\'Icha', sub: 'Nuit' },
                  ].map((p) => {
                    const enabled =
                      localSettings.adhanAudio[p.key as keyof AppSettings['adhanAudio']];
                    return (
                      <View key={p.key} style={styles.adhanRow}>
                        <View>
                          <Text style={styles.adhanLabel}>{p.label}</Text>
                          <Text style={styles.adhanSub}>{p.sub}</Text>
                        </View>
                        <Switch
                          value={!!enabled}
                          onValueChange={() =>
                            toggleAdhanPrayer(p.key as keyof AppSettings['adhanAudio'])
                          }
                          trackColor={{ false: colors.bgCard, true: colors.emerald }}
                          thumbColor={colors.textPrimary}
                        />
                      </View>
                    );
                  })}
                </View>

                {/* Sound Type Selection */}
                <Text style={styles.sectionTitle}>Voix du Muadhin & Type d'Alerte</Text>
                <View style={styles.soundTypesContainer}>
                  {[
                    {
                      key: 'makkah',
                      label: 'Adhan de La Mecque (Al-Masjid Al-Haram)',
                      sub: 'Voix majestueuse du Muadhin de La Mecque',
                    },
                    {
                      key: 'madinah',
                      label: 'Adhan de Médine (Masjid An-Nabawi)',
                      sub: 'Douceur et sérénité de Médine l\'Illuminée',
                    },
                    {
                      key: 'quds',
                      label: 'Adhan d\'Al-Quds (Mosquée Al-Aqsa)',
                      sub: 'Tonalité traditionnelle palestinienne',
                    },
                    {
                      key: 'short_takbeer',
                      label: 'Takbeer Court (Allahu Akbar)',
                      sub: 'Annonce brève et discrète (2x)',
                    },
                    {
                      key: 'beep',
                      label: 'Bip / Notification discrète',
                      sub: 'Sonnerie discrète pour le bureau ou réunions',
                    },
                  ].map((s) => {
                    const isSelected = localSettings.adhanAudio.soundType === s.key;
                    return (
                      <TouchableOpacity
                        key={s.key}
                        style={[
                          styles.soundCard,
                          isSelected && styles.soundCardSelected,
                        ]}
                        onPress={() => setSoundType(s.key as any)}
                      >
                        <View style={styles.soundHeader}>
                          <Text style={styles.soundLabel}>{s.label}</Text>
                          {isSelected && (
                            <Ionicons name="checkmark-circle" size={20} color={colors.emerald} />
                          )}
                        </View>
                        <Text style={styles.soundSub}>{s.sub}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* TAB 5: ABOUT / À PROPOS */}
            {activeTab === 'about' && (
              <View style={styles.tabContent}>
                {/* Hero Card */}
                <View style={styles.aboutHeroCard}>
                  <View style={styles.aboutLogoWrap}>
                    <Ionicons name="compass" size={32} color={colors.emerald} />
                  </View>
                  <Text style={styles.aboutAppTitle}>Wal-asr</Text>
                  <Text style={styles.aboutAppArabic}>وَالْعَصْرِ · Par le Temps</Text>
                  <View style={styles.aboutVersionBadge}>
                    <Text style={styles.aboutVersionText}>Version 1.0.0 (Édition Finale)</Text>
                  </View>
                  <Text style={styles.aboutAppTagline}>
                    Observatoire céleste & Horaires de prière islamiques de très haute précision géodésique et astronomique.
                  </Text>
                </View>

                {/* Section 1: Moteurs de calcul scientifiques */}
                <View style={styles.aboutSectionCard}>
                  <Text style={styles.aboutSectionHeader}>MOTEURS SCIENTIFIQUES & GÉODÉSIE</Text>

                  <View style={styles.aboutFeatureRow}>
                    <View style={styles.aboutFeatureIcon}>
                      <Ionicons name="planet-outline" size={18} color={colors.emerald} />
                    </View>
                    <View style={styles.aboutFeatureContent}>
                      <Text style={styles.aboutFeatureTitle}>Éphémérides Astronomiques Locales</Text>
                      <Text style={styles.aboutFeatureDesc}>
                        Calculs d'orbites en temps réel : azimut, élévation, terminateur et phases de la Lune, ainsi que les crépuscules civils, nautiques et astronomiques.
                      </Text>
                    </View>
                  </View>

                  <View style={styles.aboutFeatureRow}>
                    <View style={styles.aboutFeatureIcon}>
                      <Ionicons name="time-outline" size={18} color={colors.emerald} />
                    </View>
                    <View style={styles.aboutFeatureContent}>
                      <Text style={styles.aboutFeatureTitle}>Horaires Islamiques Certifiés</Text>
                      <Text style={styles.aboutFeatureDesc}>
                        Calcul certifié des 5 prières quotidiennes, de l'aube (Fajr), du lever du soleil (Shuruk), du milieu de la nuit et du dernier tiers pour Tahajjud.
                      </Text>
                    </View>
                  </View>

                  <View style={styles.aboutFeatureRow}>
                    <View style={styles.aboutFeatureIcon}>
                      <Ionicons name="navigate-outline" size={18} color={colors.emerald} />
                    </View>
                    <View style={styles.aboutFeatureContent}>
                      <Text style={styles.aboutFeatureTitle}>Qibla Sensori-motrice WGS 84</Text>
                      <Text style={styles.aboutFeatureDesc}>
                        Cap grand-cercle vers la Sainte Kaaba fusionné avec les capteurs magnétiques et accélérométriques pour un guidage tactile avec retour haptique.
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Section 2: Confidentialité & Hors-ligne */}
                <View style={styles.aboutSectionCard}>
                  <Text style={styles.aboutSectionHeader}>CONFIDENTIALITÉ & SOUVERAINETÉ</Text>

                  <View style={styles.aboutFeatureRow}>
                    <View style={styles.aboutFeatureIcon}>
                      <Ionicons name="shield-checkmark-outline" size={18} color={colors.emerald} />
                    </View>
                    <View style={styles.aboutFeatureContent}>
                      <Text style={styles.aboutFeatureTitle}>100% Hors-Ligne & Zéro Traqueur</Text>
                      <Text style={styles.aboutFeatureDesc}>
                        Aucun traçage publicitaire, aucune collecte de données. Vos coordonnées GPS de haute précision restent exclusivement stockées sur votre appareil.
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Section 3: Copyright */}
                <View style={styles.aboutFooter}>
                  <Text style={styles.aboutFooterText}>
                    Conçu avec rigueur et dévotion pour la Ummah.
                  </Text>
                  <Text style={styles.aboutCopyrightText}>
                    © 2026 Wal-asr. Tous droits réservés.
                  </Text>
                </View>
              </View>
            )}

            <View style={{ height: 40 }} />
          </ScrollView>

          {/* Footer Save Button */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.saveBtn} onPress={onClose}>
              <Text style={styles.saveBtnText}>Appliquer & Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const getStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: colors.bgSecondary,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '88%',
    paddingTop: 16,
    borderTopWidth: 1,
    borderColor: colors.emerald,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: isDark ? colors.bgCard : colors.emeraldTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBarWrapper: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabBarScrollContent: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  aboutHeroCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(70, 160, 129, 0.10)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(70, 160, 129, 0.25)',
    marginBottom: 14,
    gap: 6,
  },
  aboutLogoWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(70, 160, 129, 0.20)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  aboutAppTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  aboutAppArabic: {
    fontSize: 13,
    fontWeight: '700',
    color: '#34D399',
  },
  aboutVersionBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  aboutVersionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E2E8F0',
  },
  aboutAppTagline: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  aboutSectionCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    gap: 12,
  },
  aboutSectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.6,
  },
  aboutFeatureRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  aboutFeatureIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(70, 160, 129, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  aboutFeatureContent: {
    flex: 1,
    gap: 3,
  },
  aboutFeatureTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  aboutFeatureDesc: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
    lineHeight: 16,
  },
  aboutFooter: {
    alignItems: 'center',
    paddingVertical: 12,
    gap: 4,
  },
  aboutFooterText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    textAlign: 'center',
  },
  aboutCopyrightText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
    textAlign: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 4,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 3,
    borderRadius: 10,
    gap: 3,
  },
  tabItemActive: {
    backgroundColor: colors.emeraldMuted,
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  tabLabelActive: {
    color: colors.emerald,
  },
  body: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  tabContent: {
    gap: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 8,
    letterSpacing: 0.3,
  },
  sectionHelp: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: -8,
  },
  gpsCard: {
    flexDirection: 'column',
    alignItems: 'stretch',
    backgroundColor: colors.bgCard,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    width: '100%',
  },
  gpsCardActive: {
    borderColor: colors.emerald,
    backgroundColor: colors.emeraldMuted,
  },
  gpsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  gpsIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.emeraldMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  gpsSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
  },
  activeBadge: {
    backgroundColor: colors.emerald,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    flexShrink: 0,
    alignSelf: 'center',
  },
  activeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgCard,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
  },
  citiesContainer: {
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cityRowSelected: {
    backgroundColor: colors.emeraldMuted,
  },
  cityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cityFlag: {
    fontSize: 22,
  },
  cityName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  cityCountry: {
    fontSize: 11,
    color: colors.textMuted,
  },
  methodsContainer: {
    gap: 10,
  },
  methodCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  methodCardSelected: {
    borderColor: colors.emerald,
    backgroundColor: colors.emeraldMuted,
  },
  methodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  methodLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  methodDesc: {
    fontSize: 11,
    color: colors.textMuted,
  },
  madhabToggleRow: {
    gap: 10,
  },
  madhabBtn: {
    backgroundColor: colors.bgCard,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  madhabBtnActive: {
    borderColor: colors.emerald,
    backgroundColor: colors.emeraldMuted,
  },
  madhabBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  madhabBtnTextActive: {
    color: colors.emerald,
  },
  madhabSubtext: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  offsetsContainer: {
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  offsetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  offsetLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  offsetControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  offsetBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.bgSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offsetValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.emerald,
    minWidth: 55,
    textAlign: 'center',
  },
  adhanTogglesCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  adhanRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  adhanLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  adhanSub: {
    fontSize: 11,
    color: colors.textMuted,
  },
  soundTypesContainer: {
    gap: 10,
  },
  soundCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  soundCardSelected: {
    borderColor: colors.emerald,
    backgroundColor: colors.emeraldMuted,
  },
  soundHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  soundLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  soundSub: {
    fontSize: 11,
    color: colors.textMuted,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bgSecondary,
  },
  saveBtn: {
    backgroundColor: colors.emerald,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  gpsLoadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  gpsLoadingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#34D399',
  },
  gpsErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderRadius: 8,
  },
  gpsErrorText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#F87171',
    flex: 1,
  },
  gpsPendingBox: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  gpsPendingText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
    textAlign: 'center',
  },
  gpsCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  gpsDetailsContainer: {
    width: '100%',
    marginTop: 10,
    gap: 8,
  },
  gpsDivider: {
    height: 1,
    backgroundColor: 'rgba(70, 160, 129, 0.25)',
    marginVertical: 4,
  },
  gpsLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  gpsLocationText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
  },
  gpsTelemetryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  gpsTelemetryCell: {
    width: '48%',
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    gap: 2,
  },
  gpsTelemetryLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94A3B8',
  },
  gpsTelemetryValue: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  gpsAccuracyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  gpsAccuracyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
  },
  gpsTelemetryValueEmerald: {
    fontSize: 11,
    fontWeight: '800',
    color: '#34D399',
    fontVariant: ['tabular-nums'],
  },
  gpsDmsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(70, 160, 129, 0.12)',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginTop: 2,
  },
  gpsDmsText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E2E8F0',
    fontVariant: ['tabular-nums'],
  },
  gpsRefreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#1F5F4A',
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 4,
  },
  gpsRefreshText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});