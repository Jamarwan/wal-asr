import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { EphemerisData, getPhaseTargetFraction } from '../lib/ephemeris';
import { PrayerSummary } from '../lib/prayerService';
import { MoonPhaseIcon } from './MoonPhaseIcon';
import { AstroLottie } from './AstroLottie';

function MoonProgressBar({
  fraction,
  isDark,
}: {
  fraction: number;
  isDark: boolean;
}) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: Math.min(100, Math.max(0, fraction)),
      duration: 800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [fraction, anim]);

  const widthInterpolated = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const leftInterpolated = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View
      style={[
        styles.nextPhaseTrack,
        {
          backgroundColor: isDark
            ? 'rgba(255, 255, 255, 0.12)'
            : 'rgba(0, 0, 0, 0.08)',
        },
      ]}
    >
      <Animated.View
        style={[
          styles.nextPhaseFill,
          {
            width: widthInterpolated,
            backgroundColor: isDark ? '#818CF8' : '#3B82F6',
          },
        ]}
      />
      <Animated.View
        style={[
          styles.nextPhaseThumb,
          {
            left: leftInterpolated,
            backgroundColor: isDark ? '#A5B4FC' : '#60A5FA',
          },
        ]}
      />
    </View>
  );
}

export function MoonCard({
  ephem,
  prayer,
}: {
  ephem: EphemerisData;
  prayer: PrayerSummary;
}) {
  const { theme, isDark } = useTheme();
  const next = ephem.nextMajorPhase;

  const targetFraction = next ? getPhaseTargetFraction(next.code) : 100;
  const countdownLabel = next
    ? next.daysRemaining === 0
      ? "Aujourd'hui"
      : next.daysRemaining === 1
      ? 'Demain'
      : 'Dans ' + next.daysRemaining + ' j'
    : '';

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>LUNE & SUNNAH</Text>

      {/* Row 1: Current Moon & Sunnah Times */}
      <View style={styles.contentRow}>
        {/* Dynamic SVG Moon Phase */}
        <View style={[styles.moonLeft, { backgroundColor: theme.cardAlt }]}>
          <MoonPhaseIcon
            phaseAngle={ephem.phaseAngle}
            moonFraction={ephem.moonFraction}
            size={52}
            isDark={isDark}
          />
          <Text style={[styles.moonPhaseName, { color: theme.textPrimary }]}>{ephem.moonPhase}</Text>
          <Text style={[styles.moonIllum, { color: theme.cyan }]}>
            {Math.round(ephem.moonFraction || 0)}% illuminée
          </Text>
        </View>

        {/* Ephemeris & Sunnah Night Times */}
        <View style={styles.moonRight}>
          <View style={[styles.infoRow, { backgroundColor: theme.cardAlt }]}>
            <View style={styles.infoLabelWrap}>
              <AstroLottie name="moonrise" size={20} isDark={isDark} />
              <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Lever Lune</Text>
            </View>
            <Text style={[styles.infoVal, { color: theme.textPrimary }]}>{ephem.moonriseTime ?? '—'}</Text>
          </View>

          <View style={[styles.infoRow, { backgroundColor: theme.cardAlt }]}>
            <View style={styles.infoLabelWrap}>
              <AstroLottie name="moonset" size={20} isDark={isDark} />
              <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Coucher Lune</Text>
            </View>
            <Text style={[styles.infoVal, { color: theme.textPrimary }]}>{ephem.moonsetTime ?? '—'}</Text>
          </View>

          <View style={[styles.infoRow, { backgroundColor: theme.cardAlt }]}>
            <Text style={[styles.infoLabelSunnah, { color: theme.textSecondary }]}>Milieu Nuit</Text>
            <Text style={[styles.infoVal, { color: theme.textPrimary }]}>{prayer.middleOfTheNight}</Text>
          </View>

          <View style={[styles.infoRowHighlight, { backgroundColor: theme.goldMuted, borderColor: theme.gold }]}>
            <Text style={[styles.infoLabelGold, { color: theme.goldText }]}>Dernier 1/3 (Tahajjud)</Text>
            <Text style={[styles.infoValGold, { color: theme.goldLight }]}>{prayer.lastThirdOfTheNight}</Text>
          </View>
        </View>
      </View>

      {/* Row 2: Prochaine phase majeure — Mini-Carte d'Évolution Astro */}
      {next && (
        <View
          style={[
            styles.nextPhaseCard,
            {
              backgroundColor: isDark ? 'rgba(129, 140, 248, 0.08)' : '#F8FAFC',
              borderColor: isDark ? 'rgba(129, 140, 248, 0.20)' : 'rgba(226, 232, 240, 0.9)',
            },
          ]}
        >
          {/* Ligne 1 : Bulle icône + Nom de phase + Compte à rebours */}
          <View style={styles.nextPhaseHeader}>
            <View style={styles.nextPhaseHeaderLeft}>
              <View
                style={[
                  styles.nextPhaseIconBubble,
                  {
                    backgroundColor: isDark ? 'rgba(129, 140, 248, 0.18)' : '#EEF2FF',
                  },
                ]}
              >
                <MoonPhaseIcon code={next.code} size={24} isDark={isDark} />
              </View>
              <View style={styles.nextPhaseTitleGroup}>
                <Text style={[styles.nextPhaseSubtitle, { color: theme.textMuted }]}>
                  Prochaine phase
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.nextPhaseTitle, { color: theme.textPrimary }]}
                >
                  {next.label}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.nextPhaseCountdownBadge,
                {
                  backgroundColor: isDark ? 'rgba(129, 140, 248, 0.18)' : '#EEF2FF',
                  borderColor: isDark ? 'rgba(129, 140, 248, 0.28)' : 'rgba(199, 210, 254, 0.6)',
                },
              ]}
            >
              <Feather name="clock" size={11} color={isDark ? '#A5B4FC' : '#4F46E5'} />
              <Text style={[styles.nextPhaseCountdownText, { color: isDark ? '#C7D2FE' : '#4338CA' }]}>
                {countdownLabel}
              </Text>
            </View>
          </View>

          {/* Ligne 2 : Progression (actuel vs cible) + Barre */}
          <View style={styles.nextPhaseProgressSection}>
            <View style={styles.nextPhaseProgressLabels}>
              <Text style={[styles.nextPhaseProgressCurrent, { color: theme.textPrimary }]}>
                {ephem.moonFraction}%
                <Text style={[styles.nextPhaseProgressSubLabel, { color: theme.textMuted }]}>
                  {' '}actuel
                </Text>
              </Text>
              <Text style={[styles.nextPhaseProgressTarget, { color: isDark ? '#A5B4FC' : '#4F46E5' }]}>
                {targetFraction}%
                <Text style={[styles.nextPhaseProgressSubLabel, { color: theme.textMuted }]}>
                  {' '}{next.label}
                </Text>
              </Text>
            </View>

            <MoonProgressBar fraction={ephem.moonFraction} isDark={isDark} />
          </View>

          {/* Ligne 3 : Date & Heure du pic céleste */}
          <View style={styles.nextPhaseFooter}>
            <Feather name="calendar" size={12} color={isDark ? '#818CF8' : '#6366F1'} />
            <Text style={[styles.nextPhaseDateText, { color: theme.textSecondary }]}>
              {next.formattedDate}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  contentRow: {
    flexDirection: 'row',
    gap: 12,
  },
  moonLeft: {
    width: 120,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moonPhaseName: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 8,
  },
  moonIllum: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 4,
  },
  moonRight: {
    flex: 1,
    gap: 6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  infoLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  infoLabelSunnah: {
    fontSize: 11,
    fontWeight: '600',
    paddingLeft: 2,
  },
  infoVal: {
    fontSize: 12,
    fontWeight: '800',
  },
  infoRowHighlight: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  infoLabelGold: {
    fontSize: 11,
    fontWeight: '700',
    paddingLeft: 2,
  },
  infoValGold: {
    fontSize: 12,
    fontWeight: '900',
  },
  nextPhaseCard: {
    marginTop: 14,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  nextPhaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nextPhaseHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  nextPhaseIconBubble: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextPhaseTitleGroup: {
    flex: 1,
  },
  nextPhaseSubtitle: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  nextPhaseTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 1,
  },
  nextPhaseCountdownBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  nextPhaseCountdownText: {
    fontSize: 11,
    fontWeight: '700',
  },
  nextPhaseProgressSection: {
    marginTop: 10,
  },
  nextPhaseProgressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 6,
  },
  nextPhaseProgressCurrent: {
    fontSize: 12,
    fontWeight: '800',
  },
  nextPhaseProgressTarget: {
    fontSize: 12,
    fontWeight: '800',
  },
  nextPhaseProgressSubLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  nextPhaseTrack: {
    height: 6,
    borderRadius: 3,
    position: 'relative',
    overflow: 'visible',
  },
  nextPhaseFill: {
    height: 6,
    borderRadius: 3,
  },
  nextPhaseThumb: {
    position: 'absolute',
    top: -3,
    width: 12,
    height: 12,
    borderRadius: 6,
    marginLeft: -6,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  nextPhaseFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.1)',
  },
  nextPhaseDateText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
