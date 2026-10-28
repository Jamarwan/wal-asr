import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GoldBorderCard } from './GoldBorderCard';
import { useTheme } from '../theme/ThemeContext';

/**
 * HeaderShortcutPill
 *
 * Pastille glassmorphism flottante regroupant les raccourcis du header
 * (Qibla, Saint Coran, Réglages) — inspirée du FloatingTabPill du projet YO.
 *
 * Chaque bouton est une pastille autonome dans un conteneur arrondi translucide.
 * La capsule reprend le traitement « verre dépoli » (bordures multi-tons,
 * ombre colorée, fond semi-transparent) du composant YO.
 */

export interface ShortcutItem {
  /** Identifiant unique du raccourci */
  id: string;
  /** Icône Ionicons (ignorée si `emoji` est fourni) */
  icon?: keyof typeof Ionicons.glyphMap;
  /** Emoji affiché à la place de l'icône (ex: drapeau 🇫🇷) */
  emoji?: string;
  /** Libellé affiché à côté de l'icône (chaîne vide = icône seule) */
  label?: string;
  /** Badge texte éventuel (ex: 'FR', 'ع', 'EN') */
  badge?: string;
  /** Si true, la pastille s'affiche dans son état « actif » (fond émeraude) */
  active?: boolean;
  /** Callback au tap */
  onPress: () => void;
  /** Libellé d'accessibilité */
  accessibilityLabel?: string;
}

export interface HeaderShortcutPillProps {
  items: ShortcutItem[];
  isDark?: boolean;
  isRTL?: boolean;
  /** Couleur principale (active fill). Défaut : vert émeraude Wal-Asr */
  accentColor?: string;
  /** Couleur claire de l'accent (bordure active) */
  accentLight?: string;
  /** Style personnalisé pour le conteneur GoldBorderCard */
  style?: any;
}

/** Hauteur de la capsule */
const PILL_HEIGHT = 52;
/** Marge interne horizontale */
const PILL_PADDING_H = 4;
/** Séparateur entre boutons */
const SEPARATOR_W = 1;

export function HeaderShortcutPill({
  items,
  isDark = false,
  isRTL = false,
  accentColor = '#1B6B52',
  accentLight = '#4ADE80',
  style,
}: HeaderShortcutPillProps) {
  const { theme } = useTheme();
  if (!items.length) return null;

  return (
    <GoldBorderCard
      borderWidth={1.5}
      borderRadius={PILL_HEIGHT / 2}
      angle="diagonal"
      innerBackgroundColor={theme.badgeBg}
      glow={true}
      style={[styles.pillCard, style]}
    >
      <View
        style={[
          styles.pill,
          isRTL && { flexDirection: 'row-reverse' },
          {
            height: PILL_HEIGHT,
            paddingHorizontal: PILL_PADDING_H,
            borderRadius: PILL_HEIGHT / 2,
            backgroundColor: 'transparent',
            borderWidth: 0,
            shadowOpacity: 0,
            elevation: 0,
          },
        ]}
      >
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const isIconOnly = !item.label || item.label === '';

          const iconColor = item.active ? theme.gold : '#f2e7d2';
          const labelColor = item.active ? theme.gold : '#f2e7d2';

          return (
            <React.Fragment key={item.id}>
              <Pressable
                onPress={item.onPress}
                hitSlop={6}
                focusable={false}
                accessibilityLabel={item.accessibilityLabel ?? item.label}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.btn,
                  isIconOnly && styles.btnIconOnly,
                  item.active && {
                    backgroundColor: '#f2e7d2',
                    borderRadius: PILL_HEIGHT / 2 - 4,
                  },
                  pressed && { opacity: 0.72 },
                ]}
              >
                <View style={styles.iconWithBadge}>
                  {item.emoji ? (
                    <Text style={styles.emoji}>{item.emoji}</Text>
                  ) : (
                    <Ionicons
                      name={item.icon ?? 'ellipse-outline'}
                      size={24}
                      color={iconColor}
                    />
                  )}
                  {Boolean(item.badge) && (
                    <View
                      style={[
                        styles.badge,
                        {
                          backgroundColor: item.active
                            ? theme.emeraldMuted
                            : 'rgba(242, 231, 210, 0.18)',
                          borderColor: item.active
                            ? theme.emerald
                            : 'rgba(212, 175, 55, 0.45)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          { color: iconColor },
                        ]}
                      >
                        {item.badge}
                      </Text>
                    </View>
                  )}
                </View>

                {!isIconOnly && (
                  <Text
                    style={[
                      styles.label,
                      {
                        color: labelColor,
                        fontFamily: item.active ? 'Outfit_700Bold' : 'Outfit_600SemiBold',
                        fontWeight: item.active ? '800' : '700',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                )}
              </Pressable>

              {/* Séparateur vertical fin entre les boutons (sauf après le dernier) */}
              {!isLast && (
                <View
                  style={[
                    styles.separator,
                    {
                      backgroundColor: 'rgba(207, 174, 104, 0.35)',
                    },
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>
    </GoldBorderCard>
  );
}

const styles = StyleSheet.create({
  pillCard: {
    width: '100%',
    alignSelf: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minHeight: 34,
  },
  btnIconOnly: {
    flex: 1,
    paddingHorizontal: 4,
  },
  iconWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  badge: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 5,
    borderWidth: 1,
  },
  badgeText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 9.5,
    fontWeight: '800',
  },
  emoji: {
    fontSize: 22,
    lineHeight: 28,
  },
  label: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 13,
  },
  separator: {
    width: SEPARATOR_W,
    height: 18,
    borderRadius: 1,
  },
});