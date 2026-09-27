import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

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
  /** Icône Ionicons */
  icon: keyof typeof Ionicons.glyphMap;
  /** Libellé affiché à côté de l'icône (chaîne vide = icône seule) */
  label: string;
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
  /** Couleur principale (active fill). Défaut : vert émeraude Wal-Asr */
  accentColor?: string;
  /** Couleur claire de l'accent (bordure active) */
  accentLight?: string;
}

/** Hauteur de la capsule */
const PILL_HEIGHT = 46;
/** Marge interne horizontale */
const PILL_PADDING_H = 8;
/** Séparateur entre boutons */
const SEPARATOR_W = 1;

export function HeaderShortcutPill({
  items,
  isDark = false,
  accentColor = '#1B6B52',
  accentLight = '#4ADE80',
}: HeaderShortcutPillProps) {
  if (!items.length) return null;

  return (
    <View
      style={[
        styles.pill,
        {
          height: PILL_HEIGHT,
          paddingHorizontal: PILL_PADDING_H,
          borderRadius: PILL_HEIGHT / 2,
          // ── Glassmorphism ──────────────────────────────────────────────────
          backgroundColor: isDark
            ? 'rgba(15, 35, 28, 0.92)'
            : 'rgba(255, 255, 255, 0.88)',
          // Bordures multi-tons façon YO
          borderTopColor: isDark
            ? 'rgba(255, 255, 255, 0.09)'
            : 'rgba(255, 255, 255, 1.0)',
          borderLeftColor: isDark
            ? 'rgba(255, 255, 255, 0.06)'
            : 'rgba(255, 255, 255, 0.85)',
          borderRightColor: isDark
            ? 'rgba(255, 255, 255, 0.06)'
            : 'rgba(255, 255, 255, 0.65)',
          borderBottomColor: isDark
            ? 'rgba(0, 0, 0, 0.55)'
            : 'rgba(0, 0, 0, 0.07)',
          // Ombre colorée signature
          shadowColor: accentColor,
          shadowOpacity: isDark ? 0.40 : 0.22,
        },
      ]}
    >
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        const isIconOnly = item.label === '';

        return (
          <React.Fragment key={item.id}>
            <Pressable
              onPress={item.onPress}
              hitSlop={6}
              accessibilityLabel={item.accessibilityLabel ?? item.label}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.btn,
                isIconOnly && styles.btnIconOnly,
                item.active && {
                  backgroundColor: isDark
                    ? `${accentColor}33`
                    : `${accentColor}18`,
                  borderColor: isDark
                    ? `${accentLight}44`
                    : `${accentColor}30`,
                  borderWidth: 1,
                  borderRadius: PILL_HEIGHT / 2 - 4,
                },
                pressed && { opacity: 0.72 },
              ]}
            >
              <Ionicons
                name={item.icon}
                size={19}
                color={
                  item.active
                    ? isDark
                      ? accentLight
                      : accentColor
                    : isDark
                      ? 'rgba(255,255,255,0.60)'
                      : accentColor
                }
              />
              {!isIconOnly && (
                <Text
                  style={[
                    styles.label,
                    {
                      color: item.active
                        ? isDark
                          ? accentLight
                          : accentColor
                        : isDark
                          ? 'rgba(255,255,255,0.82)'
                          : '#1a1a1a',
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
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.10)'
                      : 'rgba(0,0,0,0.10)',
                  },
                ]}
              />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    // Ombre
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 5,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  btnIconOnly: {
    paddingHorizontal: 11,
  },
  label: {
    fontSize: 14.5,
  },
  separator: {
    width: SEPARATOR_W,
    height: 22,
    borderRadius: 1,
  },
});