import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable, Image } from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { SupportedLanguage, toArabicDigits, getTranslation } from '../lib/i18n/translations';
import { computeCelestialSky, VisibleBodyItem } from '../lib/celestialService';

const CELESTIAL_PHOTOS: Record<string, any> = {
  sun: require('../assets/celestial/sun.png'),
  moon: require('../assets/celestial/moon.png'),
  mercury: require('../assets/celestial/mercury.png'),
  venus: require('../assets/celestial/venus.png'),
  earth: require('../assets/celestial/earth.png'),
  mars: require('../assets/celestial/mars.png'),
  jupiter: require('../assets/celestial/jupiter.png'),
  saturn: require('../assets/celestial/saturn.png'),
};

export interface VisibleCelestialBodiesCardProps {
  lat: number;
  lon: number;
  date?: Date;
  language?: SupportedLanguage;
}

export const VisibleCelestialBodiesCard: React.FC<VisibleCelestialBodiesCardProps> = ({
  lat,
  lon,
  date = new Date(),
  language = 'fr',
}) => {
  const { theme, isDark } = useTheme();
  const t = getTranslation(language);
  const isRTL = language === 'ar';

  const [activeFilter, setActiveFilter] = useState<'all' | 'planetsMoon' | 'stars'>('all');
  const [sortBy, setSortBy] = useState<'alt' | 'mag'>('alt');
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Calcul astronomique conforme à la carte du ciel
  const celestialData = useMemo(() => {
    return computeCelestialSky(lat, lon, date, language);
  }, [lat, lon, date, language]);

  const filteredItems = useMemo(() => {
    let list: VisibleBodyItem[] = [];
    if (activeFilter === 'all') {
      list = [...celestialData.allVisible];
    } else if (activeFilter === 'planetsMoon') {
      list = [...celestialData.planetsAndMoon];
    } else {
      list = [...celestialData.stars];
    }

    if (sortBy === 'alt') {
      list.sort((a, b) => b.altitude - a.altitude);
    } else {
      list.sort((a, b) => a.magnitude - b.magnitude);
    }
    return list;
  }, [celestialData, activeFilter, sortBy]);

  const INITIAL_COUNT = 6;
  const displayedItems = isExpanded
    ? filteredItems
    : filteredItems.slice(0, INITIAL_COUNT);
  const hasMore = filteredItems.length > INITIAL_COUNT;

  // Helper pour l'icône de chaque astre (vrais clichés photographiques spatiaux)
  const renderBodyIcon = (item: VisibleBodyItem) => {
    const photo =
      CELESTIAL_PHOTOS[item.key] ||
      (item.type === 'sun' ? CELESTIAL_PHOTOS.sun : item.type === 'moon' ? CELESTIAL_PHOTOS.moon : null);

    if (photo) {
      return (
        <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)' }]}>
          <Image
            source={photo}
            style={styles.photoIcon}
            resizeMode="contain"
          />
        </View>
      );
    }
    // Étoile
    return (
      <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)' }]}>
        <Ionicons name="star" size={14} color={item.magnitude <= 0.5 ? '#FBBF24' : '#E2E8F0'} />
      </View>
    );
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      {/* ── En-tête de la carte ── */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.headerLeft, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.headerIconWrap, { backgroundColor: theme.emeraldMuted }]}>
            <Ionicons name="sparkles-outline" size={16} color={theme.emerald} />
          </View>
          <View style={isRTL ? { alignItems: 'flex-end' } : {}}>
            <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
              {t.visibleBodiesTitle}
            </Text>
            <Text style={[styles.cardSubtitle, { color: theme.textMuted }]}>
              {t.visibleBodiesSub}
            </Text>
          </View>
        </View>

        {/* Badge compteur conforme à la carte */}
        <View style={[styles.countBadge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <Text style={[styles.countBadgeText, { color: theme.emerald }]}>
            {isRTL
              ? `${toArabicDigits(celestialData.countTotal)} ${t.bodiesAboveHorizon}`
              : `${celestialData.countTotal} ${t.bodiesAboveHorizon}`}
          </Text>
        </View>
      </View>

      {/* ── Filtres & Tri (Chips) ── */}
      <View style={[styles.controlsRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.filterGroup, isRTL && { flexDirection: 'row-reverse' }]}>
          <TouchableOpacity
            style={[
              styles.filterChip,
              { backgroundColor: activeFilter === 'all' ? theme.emerald : theme.cardAlt, borderColor: theme.cardBorder },
            ]}
            onPress={() => setActiveFilter('all')}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.filterChipText,
                { color: activeFilter === 'all' ? '#FFFFFF' : theme.textSecondary },
                activeFilter === 'all' && { fontWeight: '800' },
              ]}
            >
              {t.filterAll} ({celestialData.countTotal})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterChip,
              { backgroundColor: activeFilter === 'planetsMoon' ? theme.emerald : theme.cardAlt, borderColor: theme.cardBorder },
            ]}
            onPress={() => setActiveFilter('planetsMoon')}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.filterChipText,
                { color: activeFilter === 'planetsMoon' ? '#FFFFFF' : theme.textSecondary },
                activeFilter === 'planetsMoon' && { fontWeight: '800' },
              ]}
            >
              {t.filterPlanetsMoon} ({celestialData.planetsAndMoon.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterChip,
              { backgroundColor: activeFilter === 'stars' ? theme.emerald : theme.cardAlt, borderColor: theme.cardBorder },
            ]}
            onPress={() => setActiveFilter('stars')}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.filterChipText,
                { color: activeFilter === 'stars' ? '#FFFFFF' : theme.textSecondary },
                activeFilter === 'stars' && { fontWeight: '800' },
              ]}
            >
              {t.filterStars} ({celestialData.stars.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Bouton de bascule de Tri (Alt vs Mag) */}
        <TouchableOpacity
          style={[
            styles.sortBtn,
            { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
          onPress={() => setSortBy((prev) => (prev === 'alt' ? 'mag' : 'alt'))}
          activeOpacity={0.7}
        >
          <Ionicons
            name={sortBy === 'alt' ? 'arrow-up-circle-outline' : 'sparkles'}
            size={13}
            color={theme.emerald}
          />
          <Text style={[styles.sortBtnText, { color: theme.textSecondary }]}>
            {sortBy === 'alt' ? t.altitudeLabel : t.magnitudeLabel}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── Liste des astres visibles ── */}
      <View style={styles.listContainer}>
        {displayedItems.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="cloud-outline" size={28} color={theme.textMuted} />
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              {t.noBodiesVisible}
            </Text>
          </View>
        ) : (
          displayedItems.map((item, idx) => {
            const isLast = idx === displayedItems.length - 1;
            return (
              <View
                key={item.id}
                style={[
                  styles.itemRow,
                  isRTL && { flexDirection: 'row-reverse' },
                  !isLast && { borderBottomWidth: 1, borderBottomColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)' },
                ]}
              >
                {/* Icône de l'astre */}
                {renderBodyIcon(item)}

                {/* Détails nominatifs & constellation */}
                <View style={[styles.itemCenter, isRTL && { alignItems: 'flex-end' }]}>
                  <View style={[styles.nameRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={[styles.bodyName, { color: theme.textPrimary }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <View style={[styles.categoryBadge, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)', borderColor: theme.cardBorder }]}>
                      <Text style={[styles.categoryText, { color: theme.textSecondary }]}>
                        {item.categoryOrConstellation}
                      </Text>
                    </View>
                  </View>

                  {/* Direction & Azimut */}
                  <View style={[styles.azimuthRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Ionicons name="compass-outline" size={12} color={theme.emerald} />
                    <Text style={[styles.azimuthText, { color: theme.textMuted }]}>
                      {t.azimuthLabel} {item.azimuthFormatted} · {item.directionLabel}
                    </Text>
                  </View>
                </View>

                {/* Métriques : Altitude & Magnitude */}
                <View style={[styles.itemRight, isRTL && { alignItems: 'flex-start' }]}>
                  {/* Badge d'altitude */}
                  <View
                    style={[
                      styles.altPill,
                      {
                        backgroundColor: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ECFDF5',
                        borderColor: isDark ? 'rgba(16, 185, 129, 0.35)' : '#A7F3D0',
                      },
                      isRTL && { flexDirection: 'row-reverse' },
                    ]}
                  >
                    <Ionicons name="arrow-up" size={10} color="#10B981" />
                    <Text style={styles.altText}>
                      {item.altitudeFormatted}
                    </Text>
                  </View>

                  {/* Magnitude / Éclat */}
                  <Text style={[styles.magText, { color: theme.textMuted }]}>
                    {item.type === 'moon'
                      ? item.magnitudeFormatted
                      : `${t.magnitudeLabel} ${item.magnitudeFormatted}`}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* ── Bouton "Voir tous les X astres" / "Réduire" ── */}
      {hasMore && (
        <TouchableOpacity
          style={[
            styles.expandBtn,
            { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
          onPress={() => setIsExpanded((prev) => !prev)}
          activeOpacity={0.7}
        >
          <Text style={[styles.expandBtnText, { color: theme.emerald }]}>
            {isExpanded
              ? (isRTL ? 'إظهار أقل' : 'Afficher moins')
              : (isRTL
                  ? `عرض كل الأجرام (${toArabicDigits(filteredItems.length)})`
                  : `Voir tous les ${filteredItems.length} astres (+${filteredItems.length - INITIAL_COUNT})`)}
          </Text>
          <Ionicons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={14}
            color={theme.emerald}
          />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    marginTop: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  countBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 12,
    borderWidth: 1,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 6,
  },
  filterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    flex: 1,
  },
  filterChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  sortBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  listContainer: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 10,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  itemCenter: {
    flex: 1,
    justifyContent: 'center',
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  bodyName: {
    fontSize: 13,
    fontWeight: '700',
  },
  categoryBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  categoryText: {
    fontSize: 9.5,
    fontWeight: '600',
  },
  azimuthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  azimuthText: {
    fontSize: 11,
    fontWeight: '500',
  },
  itemRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 3,
  },
  altPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  altText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#10B981',
    fontVariant: ['tabular-nums'],
  },
  magText: {
    fontSize: 10,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  emptyText: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  expandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 10,
  },
  expandBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
