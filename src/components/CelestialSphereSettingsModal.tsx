import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
import { SupportedLanguage } from '../lib/i18n/translations';
import { CelestialSphereSettings } from '../lib/celestialSphereService';

interface Props {
  visible: boolean;
  onClose: () => void;
  settings: CelestialSphereSettings;
  onSave: (newSettings: CelestialSphereSettings) => void;
  language?: SupportedLanguage;
}

export const CelestialSphereSettingsModal: React.FC<Props> = ({
  visible,
  onClose,
  settings,
  onSave,
  language = 'fr',
}) => {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';
  const [draft, setDraft] = useState<CelestialSphereSettings>(settings);

  useEffect(() => {
    if (visible) {
      setDraft(settings);
    }
  }, [visible, settings]);

  const toggleOption = (key: keyof CelestialSphereSettings) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setDraft((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSave = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onSave(draft);
    onClose();
  };

  const title =
    language === 'ar'
      ? 'إعدادات القبة السماوية'
      : language === 'en'
      ? 'Celestial sphere settings'
      : 'Paramètres de la sphère céleste';

  const labelCancel = language === 'ar' ? 'إلغاء' : language === 'en' ? 'CANCEL' : 'ANNULER';
  const labelOk = language === 'ar' ? 'موافق' : 'OK';

  const options: { key: keyof CelestialSphereSettings; label: string }[] = [
    {
      key: 'showPlanets',
      label:
        language === 'ar'
          ? "الكواكب"
          : language === 'en'
          ? "Planets"
          : "Planètes",
    },
    {
      key: 'showStars',
      label:
        language === 'ar'
          ? "النجوم اللامعة"
          : language === 'en'
          ? "Bright stars"
          : "Étoiles",
    },
    {
      key: 'showGrid',
      label:
        language === 'ar'
          ? "الشبكة السماوية"
          : language === 'en'
          ? "Celestial grid"
          : "Grille céleste",
    },
    {
      key: 'showConstellations',
      label:
        language === 'ar'
          ? "المجموعات النجمية والبروج"
          : language === 'en'
          ? "Constellations & figures"
          : "Tracé des constellations",
    },
    {
      key: 'showEquator',
      label:
        language === 'ar'
          ? "خط الاستواء السماوي"
          : language === 'en'
          ? "Celestial equator"
          : "L'équateur",
    },
    {
      key: 'showEcliptic',
      label:
        language === 'ar'
          ? "دائرة البروج"
          : language === 'en'
          ? "Ecliptic"
          : "L'écliptique",
    },
    {
      key: 'showRays',
      label:
        language === 'ar'
          ? "زاويتا السمت والارتفاع للشمس والقمر"
          : language === 'en'
          ? "Azimuth and elevation angles of the Sun and Moon"
          : "Angles d'azimut et d'élévation du Soleil et de la Lune",
    },
    {
      key: 'redArrowPointsSouth',
      label:
        language === 'ar'
          ? "السهم الأحمر يشير إلى الجنوب"
          : language === 'en'
          ? "The red arrow points south"
          : "La flèche rouge pointe vers le sud",
    },
    {
      key: 'showPaths',
      label:
        language === 'ar'
          ? "إظهار المسار"
          : language === 'en'
          ? "Show path"
          : "Afficher chemin",
    },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={[styles.backdrop, { backgroundColor: theme.modalOverlay }]}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.dialogCard,
                { backgroundColor: theme.card, borderColor: theme.border },
                isRTL && styles.dialogCardRTL,
              ]}
            >
              <Text style={[styles.title, { color: theme.gold }, isRTL && styles.textRTL]}>{title}</Text>

              <View style={styles.optionsList}>
                {options.map((item) => {
                  const isChecked = !!draft[item.key];
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[styles.optionRow, isRTL && styles.optionRowRTL]}
                      onPress={() => toggleOption(item.key)}
                      activeOpacity={0.7}
                    >
                      <View
                        style={[
                          styles.checkbox,
                          { borderColor: isDark ? '#94A3B8' : theme.textMuted },
                          isChecked && {
                            borderColor: isDark ? theme.emerald : '#00798E',
                            backgroundColor: isDark ? '#0F4D44' : '#00798E',
                          },
                        ]}
                      >
                        {isChecked && (
                          <Ionicons name="checkmark" size={16} color="#F2E7D2" />
                        )}
                      </View>
                      <Text style={[styles.optionLabel, { color: theme.textPrimary }, isRTL && styles.textRTL]}>
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={[styles.actionsRow, isRTL && styles.actionsRowRTL]}>
                <TouchableOpacity onPress={onClose} style={styles.btnAction} activeOpacity={0.6}>
                  <Text style={[styles.btnCancelText, { color: theme.textSecondary }]}>{labelCancel}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleSave} style={styles.btnAction} activeOpacity={0.6}>
                  <Text style={[styles.btnOkText, { color: theme.gold }]}>{labelOk}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#1C2326',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A363B',
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 16,
  },
  dialogCardRTL: {
    direction: 'rtl',
  },
  title: {
    fontSize: 17,
    fontFamily: 'Outfit_700Bold',
    color: '#38BDF8',
    marginBottom: 20,
    letterSpacing: 0.2,
  },
  optionsList: {
    marginBottom: 16,
    gap: 16,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  optionRowRTL: {
    flexDirection: 'row-reverse',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 3,
    borderWidth: 1.8,
    borderColor: '#94A3B8',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    borderColor: '#38BDF8',
    backgroundColor: '#0F2936',
  },
  optionLabel: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Outfit_500Medium',
    color: '#F1F5F9',
    lineHeight: 20,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 20,
    marginTop: 10,
    paddingTop: 8,
  },
  actionsRowRTL: {
    flexDirection: 'row-reverse',
  },
  btnAction: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  btnCancelText: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    color: '#38BDF8',
    letterSpacing: 0.6,
  },
  btnOkText: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    color: '#38BDF8',
    letterSpacing: 0.6,
  },
  textRTL: {
    textAlign: 'right',
  },
});
