import React, { useRef, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, PanResponder, Modal, LayoutAnimation } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { getReciter } from '../../quran/recitersCatalog';
import { getSurahMeta } from '../../quran/surahsCatalog';
import { toArabicDigits } from '../../lib/i18n/translations';
import { GoldBorderCard } from '../GoldBorderCard';
import { AyahPickerModal } from './AyahPickerModal';

interface Props {
  surahNumber: number;
  ayahNumber: number;
  reciterId: string;
  isPlaying: boolean;
  isLoading: boolean;
  volume?: number;
  isMuted?: boolean;
  playbackRate?: number;
  onPlaybackRateChange?: (rate: number) => void;
  sleepTimerMode?: number | 'end_of_surah' | null;
  sleepTimerRemainingSec?: number | null;
  onSetSleepTimer?: (mode: number | 'end_of_surah' | null) => void;
  onPlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onStartSurah?: () => void;
  onEndSurah?: () => void;
  onSelectAyah?: (ayahNumber: number) => void;
  onNextSurah?: () => void;
  onPreviousSurah?: () => void;
  onStop: () => void;
  onOpenReciterPicker?: () => void;
  onOpenSurahPicker?: () => void;
  onOpenQuran?: () => void;
  onCloseQuran?: () => void;
  onPress?: () => void;
  onVolumeChange?: (vol: number) => void;
  onToggleMute?: () => void;
  containerStyle?: any;
  isRTL?: boolean;
  language?: 'fr' | 'en' | 'ar';
  compact?: boolean;
  minimized?: boolean;
  onMinimizeChange?: (minimized: boolean) => void;
}

export const QuranMiniPlayer: React.FC<Props> = ({
  surahNumber,
  ayahNumber,
  reciterId,
  isPlaying,
  isLoading,
  volume = 1,
  isMuted = false,
  playbackRate = 1.0,
  onPlaybackRateChange,
  sleepTimerMode = null,
  sleepTimerRemainingSec = null,
  onSetSleepTimer,
  onPlayPause,
  onNext,
  onPrevious,
  onStartSurah,
  onEndSurah,
  onSelectAyah,
  onNextSurah,
  onPreviousSurah,
  onStop,
  onOpenReciterPicker,
  onOpenSurahPicker,
  onOpenQuran,
  onCloseQuran,
  onPress,
  onVolumeChange,
  onToggleMute,
  containerStyle,
  isRTL,
  language = 'fr',
  compact = false,
  minimized,
  onMinimizeChange,
}) => {
  const { theme, isDark } = useTheme();
  const [isExpanded, setIsExpanded] = useState(false);
  const [internalMinimized, setInternalMinimized] = useState(false);
  const isMinimized = minimized !== undefined ? minimized : internalMinimized;

  const setMinimizedState = (newVal: boolean) => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    } catch {}
    setInternalMinimized(newVal);
    onMinimizeChange?.(newVal);
  };

  const [isSleepModalVisible, setIsSleepModalVisible] = useState(false);
  const [isAyahPickerVisible, setIsAyahPickerVisible] = useState(false);
  const surahMeta = getSurahMeta(surahNumber);
  const reciter = getReciter(reciterId);

  const SPEED_OPTIONS = [1.0, 1.25, 1.5, 0.75];
  const handleCycleSpeed = () => {
    if (!onPlaybackRateChange) return;
    const current = playbackRate || 1.0;
    const currentIndex = SPEED_OPTIONS.indexOf(current);
    const nextRate = SPEED_OPTIONS[(currentIndex + 1) % SPEED_OPTIONS.length];
    onPlaybackRateChange(nextRate);
  };

  const formatRemainingSec = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const effectiveVol = isMuted ? 0 : volume;
  const [isDragging, setIsDragging] = useState(false);
  const [dragVol, setDragVol] = useState<number>(effectiveVol);

  const displayVol = isDragging ? dragVol : effectiveVol;
  const displayMuted = isDragging ? dragVol === 0 : isMuted;

  const trackWidthRef = useRef(140);
  const grantXRef = useRef(0);
  const trackRef = useRef<View>(null);

  const lastVolumeCallRef = useRef<number>(0);
  const pendingVolumeRef = useRef<number | null>(null);
  const volumeTimeoutRef = useRef<any>(null);

  const emitVolume = (vol: number, force: boolean = false) => {
    if (!onVolumeChange) return;
    const now = Date.now();
    if (force || now - lastVolumeCallRef.current >= 35) {
      lastVolumeCallRef.current = now;
      if (volumeTimeoutRef.current) {
        clearTimeout(volumeTimeoutRef.current);
        volumeTimeoutRef.current = null;
      }
      pendingVolumeRef.current = null;
      onVolumeChange(vol);
    } else {
      pendingVolumeRef.current = vol;
      if (!volumeTimeoutRef.current) {
        volumeTimeoutRef.current = setTimeout(() => {
          volumeTimeoutRef.current = null;
          if (pendingVolumeRef.current !== null && onVolumeChange) {
            lastVolumeCallRef.current = Date.now();
            onVolumeChange(pendingVolumeRef.current);
            pendingVolumeRef.current = null;
          }
        }, 35);
      }
    }
  };

  const getRatioFromLocalX = (x: number) => {
    if (trackWidthRef.current <= 0) return 0.5;
    let ratio = x / trackWidthRef.current;
    if (isRTL) ratio = 1 - ratio;
    return Math.max(0, Math.min(1, ratio));
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          setIsDragging(true);
          const localX = evt.nativeEvent.locationX;
          grantXRef.current = localX;
          const clamped = getRatioFromLocalX(localX);
          setDragVol(clamped);
          emitVolume(clamped, false);
        },
        onPanResponderMove: (_evt, gestureState) => {
          const currentX = grantXRef.current + gestureState.dx;
          const clamped = getRatioFromLocalX(currentX);
          setDragVol(clamped);
          emitVolume(clamped, false);
        },
        onPanResponderRelease: (_evt, gestureState) => {
          const currentX = grantXRef.current + gestureState.dx;
          const clamped = getRatioFromLocalX(currentX);
          emitVolume(clamped, true);
          setIsDragging(false);
        },
        onPanResponderTerminate: () => {
          setIsDragging(false);
        },
      }),
    [isRTL, onVolumeChange]
  );

  const handleOpenTarget = onOpenQuran || onPress;

  // Rendu ultra-compact pour le lecteur dans le Mushaf / Coran (barre fine ~50px)
  if (compact && !isExpanded) {
    return (
      <GoldBorderCard
        borderWidth={1.2}
        borderRadius={16}
        angle="diagonal"
        glow={true}
        innerBackgroundColor={theme.card}
        style={[
          styles.compactContainer,
          containerStyle,
        ]}
        contentStyle={styles.compactContent}
      >
        <View style={[styles.compactRow, isRTL && { flexDirection: 'row-reverse' }]}>
          {/* Bouton Play / Pause doré */}
          <GoldBorderCard
            borderWidth={1.2}
            borderRadius={18}
            glow={true}
            innerGradient={true}
          >
            <TouchableOpacity
              style={styles.compactPlayBtnInner}
              onPress={onPlayPause}
              activeOpacity={0.7}
              accessibilityLabel={
                isPlaying
                  ? language === 'ar' ? 'إيقاف مؤقت' : 'Pause'
                  : language === 'ar' ? 'تشغيل' : language === 'en' ? 'Play' : 'Lecture'
              }
            >
              {isLoading ? (
                <Ionicons name="reload" size={15} color="#081c15" />
              ) : isPlaying ? (
                <Ionicons name="pause" size={15} color="#081c15" />
              ) : (
                <Ionicons name="play" size={15} color="#081c15" style={{ marginLeft: 1 }} />
              )}
            </TouchableOpacity>
          </GoldBorderCard>

          {/* Titre Sourate · Verset + Récitateur */}
          <TouchableOpacity
            style={[styles.compactInfoCol, isRTL && { alignItems: 'flex-end' }]}
            onPress={onOpenReciterPicker}
            activeOpacity={0.7}
            accessibilityLabel={
              language === 'ar' ? 'تغيير القارئ' : language === 'en' ? 'Change reciter' : 'Changer de récitateur'
            }
          >
            <Text
              style={[
                styles.compactSurahTitle,
                isRTL && styles.arabicSurahTitle,
                { color: isDark ? '#FFF9E6' : '#FFFFFF' },
              ]}
              numberOfLines={1}
            >
              {isRTL && surahMeta
                ? `${surahMeta.arabic} · آية ${toArabicDigits(ayahNumber)}/${toArabicDigits(surahMeta.ayahCount)}`
                : surahMeta
                ? `${surahMeta.number}. ${surahMeta.romanized} · v. ${ayahNumber}/${surahMeta.ayahCount}`
                : `Verset ${ayahNumber}`}
            </Text>
            <Text style={[styles.compactReciterSub, { color: theme.gold }]} numberOfLines={1}>
              {reciter?.name ?? 'Récitateur'} ▾
            </Text>
          </TouchableOpacity>

          {/* Contrôles de navigation et options */}
          <View style={[styles.compactControlsGroup, isRTL && { flexDirection: 'row-reverse' }]}>
            <TouchableOpacity
              style={styles.compactIconBtn}
              onPress={isRTL ? onNext : onPrevious}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              accessibilityLabel={
                language === 'ar' ? 'الآية السابقة' : language === 'en' ? 'Previous verse' : 'Verset précédent'
              }
            >
              <Ionicons name={isRTL ? 'play-skip-forward' : 'play-skip-back'} size={14} color={theme.borderGold} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.compactIconBtn}
              onPress={isRTL ? onPrevious : onNext}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              accessibilityLabel={
                language === 'ar' ? 'الآية التالية' : language === 'en' ? 'Next verse' : 'Verset suivant'
              }
            >
              <Ionicons name={isRTL ? 'play-skip-back' : 'play-skip-forward'} size={14} color={theme.borderGold} />
            </TouchableOpacity>

            {onVolumeChange && (
              <TouchableOpacity
                style={styles.compactIconBtn}
                onPress={() => setIsExpanded(true)}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                accessibilityLabel={
                  language === 'ar' ? 'ضبط مستوى الصوت' : language === 'en' ? 'Adjust volume' : 'Régler le volume'
                }
              >
                <Ionicons
                  name={displayMuted ? 'volume-mute' : 'volume-medium'}
                  size={15}
                  color={displayMuted ? '#EF4444' : theme.borderGold}
                />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.compactCloseBtn}
              onPress={onStop}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel={
                language === 'ar' ? 'إيقاف المشغل وإغلاقه' : language === 'en' ? 'Stop and close player' : 'Arrêter et fermer le lecteur'
              }
            >
              <Ionicons name="close" size={15} color={theme.borderGold} />
            </TouchableOpacity>
          </View>
        </View>
      </GoldBorderCard>
    );
  }

  if (isMinimized) {
    return (
      <View
        pointerEvents="box-none"
        style={[
          styles.minimizedSideContainer,
          isRTL ? { alignSelf: 'flex-start', marginLeft: 16 } : { alignSelf: 'flex-end', marginRight: 16 },
        ]}
      >
        <TouchableOpacity
          onPress={() => setMinimizedState(false)}
          onLongPress={onPlayPause}
          delayLongPress={350}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={
            language === 'ar'
              ? 'توسيع المشغل (المس للعودة، ضغط مطول للتشغيل/الإيقاف)'
              : language === 'en'
              ? 'Expand player (Tap to return, long press to play/pause)'
              : 'Agrandir le lecteur (Taper pour revenir, appui long pour lecture/pause)'
          }
        >
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={24}
            glow={true}
            innerGradient={true}
            style={styles.minimizedGoldCard}
          >
            <View style={styles.minimizedBtnInner}>
              {isLoading ? (
                <Ionicons name="reload" size={20} color="#081c15" />
              ) : isPlaying ? (
                <Ionicons name="pause" size={20} color="#081c15" />
              ) : (
                <Ionicons name="play" size={20} color="#081c15" style={{ marginLeft: 2 }} />
              )}
            </View>
          </GoldBorderCard>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <GoldBorderCard
      borderWidth={1.5}
      borderRadius={22}
      angle="diagonal"
      glow={true}
      innerBackgroundColor={theme.card}
      style={[
        styles.fullFloatingCard,
        containerStyle,
      ]}
      contentStyle={{
        paddingHorizontal: 14,
        paddingVertical: 11,
      }}
    >
      {/* Bouton pour replier vers la barre compacte */}
      {compact && (
        <TouchableOpacity
          style={styles.compactCollapseBtn}
          onPress={() => setIsExpanded(false)}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-down" size={16} color={theme.borderGold} />
          <Text style={[styles.compactCollapseText, { color: theme.gold }]}>
            {language === 'ar' ? 'تصغير شريط المشغل' : language === 'en' ? 'Collapse player' : 'Réduire le lecteur'}
          </Text>
        </TouchableOpacity>
      )}

      {/* Line 1: CTA unique Sourate (cliquable pour choisir une sourate) + Réduire + Croix */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        {/* CTA unique Sourate */}
        <GoldBorderCard
          borderWidth={1.2}
          borderRadius={10}
          innerBackgroundColor={theme.badgeBg}
          style={[styles.surahPillCard, isRTL ? { marginLeft: 8, marginRight: 0 } : { marginRight: 8, marginLeft: 0 }]}
          contentStyle={styles.surahPillContent}
        >
          <TouchableOpacity
            style={[
              styles.surahPillInner,
              isRTL && { flexDirection: 'row-reverse' },
            ]}
            onPress={onOpenSurahPicker || onOpenQuran || onOpenReciterPicker}
            activeOpacity={0.7}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            accessibilityRole="button"
            accessibilityLabel={
              language === 'ar'
                ? 'اختيار سورة أخرى'
                : language === 'en'
                ? 'Select another surah'
                : 'Choisir une autre sourate'
            }
          >
            <Ionicons name="book-outline" size={13} color="#F2E7D2" />
            <Text
              style={[
                styles.surahPillText,
                isRTL && styles.arabicSurahPillText,
                { color: '#F2E7D2' },
              ]}
              numberOfLines={1}
            >
              {isRTL && surahMeta
                ? `${surahMeta.arabic} · ${toArabicDigits(surahMeta.number)}`
                : surahMeta
                ? `${surahMeta.number}. ${surahMeta.romanized}`
                : (language === 'ar' ? 'القرآن الكريم' : language === 'en' ? 'Holy Quran' : 'St Coran')}
            </Text>
            <Ionicons name="chevron-down" size={11} color="#F2E7D2" />
          </TouchableOpacity>
        </GoldBorderCard>

        {/* Actions header : Réduire + Croix fermeture */}
        <View style={[styles.headerActions, isRTL && { flexDirection: 'row-reverse' }]}>

          {/* Bouton Réduire vers l'icône dorée flottante */}
          <GoldBorderCard
            borderWidth={1.2}
            borderRadius={14}
            innerBackgroundColor={theme.badgeBg}
          >
            <TouchableOpacity
              style={styles.closeCornerBtnInner}
              onPress={() => setMinimizedState(true)}
              activeOpacity={0.65}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel={
                language === 'ar'
                  ? 'تصغير المشغل إلى أيقونة عائمة'
                  : language === 'en'
                  ? 'Minimize player to floating icon'
                  : 'Réduire le lecteur en icône flottante'
              }
            >
              <Ionicons name="chevron-down" size={16} color="#F2E7D2" />
            </TouchableOpacity>
          </GoldBorderCard>

          {/* Croix fermeture */}
          <GoldBorderCard
            borderWidth={1.2}
            borderRadius={14}
            innerBackgroundColor={theme.badgeBg}
          >
            <TouchableOpacity
              style={styles.closeCornerBtnInner}
              onPress={onStop}
              activeOpacity={0.65}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel={
                language === 'ar' ? 'إيقاف مشغل الصوت وإغلاقه' : language === 'en' ? 'Stop and close audio player' : 'Arrêter et fermer le lecteur audio'
              }
            >
              <Ionicons name="close" size={15} color="#F2E7D2" />
            </TouchableOpacity>
          </GoldBorderCard>
        </View>
      </View>

      {/* Line 2: Pastille de verset + Vitesse + Minuterie de sommeil + Bouton Œil (Accueil / Coran) */}
      <View style={[styles.subRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <GoldBorderCard
          borderWidth={1.2}
          borderRadius={8}
          innerBackgroundColor={theme.badgeBg}
          style={styles.pillCard}
          contentStyle={styles.pillContent}
        >
          <TouchableOpacity
            style={[styles.ayahPillInner, { flexDirection: 'row', alignItems: 'center', gap: 3.5 }]}
            onPress={() => onSelectAyah && setIsAyahPickerVisible(true)}
            activeOpacity={0.7}
            disabled={!onSelectAyah}
            accessibilityRole="button"
            accessibilityLabel={
              language === 'ar'
                ? 'اختيار رقم الآية'
                : language === 'en'
                ? 'Select verse number'
                : 'Choisir le numéro de verset'
            }
          >
            <Text style={[styles.ayahPillText, { color: '#F2E7D2' }]}>
              {isRTL
                ? `آية ${toArabicDigits(ayahNumber)}/${toArabicDigits(surahMeta?.ayahCount || 0)}`
                : `v. ${ayahNumber}/${surahMeta?.ayahCount || '-'}`}
            </Text>
            {Boolean(onSelectAyah) && (
              <Ionicons name="chevron-down" size={11} color="#F2E7D2" />
            )}
          </TouchableOpacity>
        </GoldBorderCard>

        {/* Vitesse de lecture */}
        {onPlaybackRateChange && (
          <GoldBorderCard
            borderWidth={1}
            borderRadius={8}
            innerBackgroundColor={isDark ? '#25282F' : '#E5DFD5'}
            style={[styles.pillCard, { marginHorizontal: 3 }]}
            contentStyle={styles.pillContent}
          >
            <TouchableOpacity
              style={styles.ratePillInner}
              onPress={handleCycleSpeed}
              activeOpacity={0.7}
              accessibilityLabel={
                language === 'ar' ? 'تغيير سرعة القراءة' : language === 'en' ? 'Change playback speed' : 'Changer la vitesse de lecture'
              }
            >
              <Ionicons name="speedometer-outline" size={12} color={theme.gold} />
              <Text style={[styles.ratePillText, { color: isDark ? '#F2E7D2' : theme.textPrimary }]}>
                {language === 'ar' ? `${toArabicDigits(playbackRate || 1)}×` : `${playbackRate || 1}x`}
              </Text>
            </TouchableOpacity>
          </GoldBorderCard>
        )}

        {/* Minuterie de sommeil (Sleep Timer) */}
        {onSetSleepTimer && (
          <GoldBorderCard
            borderWidth={1}
            borderRadius={8}
            innerBackgroundColor={
              sleepTimerMode
                ? theme.badgeBg
                : isDark
                ? '#25282F'
                : '#E5DFD5'
            }
            style={[styles.pillCard, { marginHorizontal: 3 }]}
            contentStyle={styles.pillContent}
          >
            <TouchableOpacity
              style={styles.sleepPillInner}
              onPress={() => setIsSleepModalVisible(true)}
              activeOpacity={0.7}
              accessibilityLabel={language === 'ar' ? 'مؤقت النوم' : language === 'en' ? 'Sleep timer' : 'Minuterie de sommeil'}
            >
              <Ionicons
                name={sleepTimerMode ? 'moon' : 'moon-outline'}
                size={12}
                color={sleepTimerMode ? '#F2E7D2' : theme.textSecondary}
              />
              <Text
                style={[
                  styles.sleepPillText,
                  {
                    color: sleepTimerMode ? '#F2E7D2' : theme.textSecondary,
                  },
                ]}
              >
                {sleepTimerRemainingSec !== null && sleepTimerRemainingSec !== undefined
                  ? (language === 'ar' ? toArabicDigits(formatRemainingSec(sleepTimerRemainingSec)) : formatRemainingSec(sleepTimerRemainingSec))
                  : sleepTimerMode === 'end_of_surah'
                  ? (language === 'ar' ? 'نهاية السورة' : language === 'en' ? 'End of surah' : 'Fin sourate')
                  : (language === 'ar' ? 'مؤقت' : language === 'en' ? 'Timer' : 'Minuteur')}
              </Text>
            </TouchableOpacity>
          </GoldBorderCard>
        )}

        {/* Bouton Œil (Retour à l'accueil sans couper l'audio / Voir dans le Coran) */}
        {Boolean(onCloseQuran || handleOpenTarget) && (
          <GoldBorderCard
            borderWidth={1}
            borderRadius={8}
            innerBackgroundColor={isDark ? '#25282F' : '#E5DFD5'}
            style={[styles.pillCard, { marginHorizontal: 3 }]}
            contentStyle={styles.pillContent}
          >
            <TouchableOpacity
              style={[styles.navPillInner, isRTL && { flexDirection: 'row-reverse' }]}
              onPress={onCloseQuran || handleOpenTarget}
              activeOpacity={0.7}
              hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
              accessibilityRole="button"
              accessibilityLabel={
                onCloseQuran
                  ? (language === 'ar'
                      ? 'الرجوع إلى الصفحة الرئيسية مع استمرار التلاوة'
                      : language === 'en'
                      ? 'Return to Home without stopping recitation'
                      : 'Retourner à l’accueil sans couper la récitation audio')
                  : (language === 'ar'
                      ? 'الرجوع إلى المصحف الشريف عند الآية الحالية'
                      : language === 'en'
                      ? 'Return to the Holy Quran'
                      : 'Retourner au Saint Coran')
              }
            >
              <Ionicons
                name={onCloseQuran ? 'eye-off-outline' : 'eye-outline'}
                size={12}
                color={theme.gold}
              />
              <Text style={[styles.navPillText, { color: isDark ? '#F2E7D2' : theme.textPrimary }]}>
                {onCloseQuran
                  ? (language === 'ar' ? 'الرئيسية' : language === 'en' ? 'Home' : 'Accueil')
                  : (language === 'ar' ? 'رجوع' : language === 'en' ? 'Return' : 'Retour')}
              </Text>
            </TouchableOpacity>
          </GoldBorderCard>
        )}
      </View>

      {/* Middle Section: Centered Symmetrical Playback Controls (5 boutons dorés circulaires) */}
      <View style={[styles.controlsRow, isRTL && { flexDirection: 'row-reverse' }]}>
        {/* 1. Saut au début de la sourate (Verset 1) */}
        <GoldBorderCard
          borderWidth={1.2}
          borderRadius={18}
          glow={true}
          innerGradient={true}
          style={styles.circleBtnCard}
          contentStyle={styles.circleBtnContent}
        >
          <TouchableOpacity
            style={styles.smallBtnInner}
            onPress={isRTL ? (onEndSurah || (() => surahMeta && onSelectAyah?.(surahMeta.ayahCount))) : (onStartSurah || (() => onSelectAyah?.(1)))}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={
              language === 'ar'
                ? 'بداية السورة (الآية 1)'
                : language === 'en'
                ? 'Start of surah (verse 1)'
                : 'Début de sourate (verset 1)'
            }
          >
            <Ionicons
              name={isRTL ? 'play-skip-forward' : 'play-skip-back'}
              size={15}
              color="#081c15"
            />
          </TouchableOpacity>
        </GoldBorderCard>

        {/* 2. Verset précédent */}
        <GoldBorderCard
          borderWidth={1.2}
          borderRadius={18}
          glow={true}
          innerGradient={true}
          style={styles.circleBtnCard}
          contentStyle={styles.circleBtnContent}
        >
          <TouchableOpacity
            style={styles.smallBtnInner}
            onPress={isRTL ? onNext : onPrevious}
            onLongPress={isRTL ? (onEndSurah || onNextSurah) : (onStartSurah || onPreviousSurah)}
            delayLongPress={350}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={
              language === 'ar'
                ? 'الآية السابقة'
                : language === 'en'
                ? 'Previous verse'
                : 'Verset précédent'
            }
          >
            <Ionicons
              name={isRTL ? 'play-forward' : 'play-back'}
              size={15}
              color="#081c15"
            />
          </TouchableOpacity>
        </GoldBorderCard>

        {/* 3. Bouton central Lecture / Pause */}
        <GoldBorderCard
          borderWidth={2}
          borderRadius={24}
          glow={true}
          innerGradient={true}
          style={styles.playBtnCard}
          contentStyle={styles.circleBtnContent}
        >
          <TouchableOpacity
            style={styles.playBtnInner}
            onPress={onPlayPause}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={
              isPlaying
                ? language === 'ar' ? 'إيقاف مؤقت' : 'Pause'
                : language === 'ar' ? 'تشغيل' : language === 'en' ? 'Play' : 'Lecture'
            }
          >
            {isLoading ? (
              <Ionicons name="reload" size={20} color="#081c15" />
            ) : isPlaying ? (
              <Ionicons name="pause" size={20} color="#081c15" />
            ) : (
              <Ionicons name="play" size={20} color="#081c15" style={{ marginLeft: 2 }} />
            )}
          </TouchableOpacity>
        </GoldBorderCard>

        {/* 4. Verset suivant */}
        <GoldBorderCard
          borderWidth={1.2}
          borderRadius={18}
          glow={true}
          innerGradient={true}
          style={styles.circleBtnCard}
          contentStyle={styles.circleBtnContent}
        >
          <TouchableOpacity
            style={styles.smallBtnInner}
            onPress={isRTL ? onPrevious : onNext}
            onLongPress={isRTL ? (onStartSurah || onPreviousSurah) : (onEndSurah || onNextSurah)}
            delayLongPress={350}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={
              language === 'ar'
                ? 'الآية التالية'
                : language === 'en'
                ? 'Next verse'
                : 'Verset suivant'
            }
          >
            <Ionicons
              name={isRTL ? 'play-back' : 'play-forward'}
              size={15}
              color="#081c15"
            />
          </TouchableOpacity>
        </GoldBorderCard>

        {/* 5. Saut à la fin de la sourate (Dernier verset) */}
        <GoldBorderCard
          borderWidth={1.2}
          borderRadius={18}
          glow={true}
          innerGradient={true}
          style={styles.circleBtnCard}
          contentStyle={styles.circleBtnContent}
        >
          <TouchableOpacity
            style={styles.smallBtnInner}
            onPress={isRTL ? (onStartSurah || (() => onSelectAyah?.(1))) : (onEndSurah || (() => surahMeta && onSelectAyah?.(surahMeta.ayahCount)))}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={
              language === 'ar'
                ? 'نهاية السورة (آخر آية)'
                : language === 'en'
                ? 'End of surah (last verse)'
                : 'Fin de sourate (dernier verset)'
            }
          >
            <Ionicons
              name={isRTL ? 'play-skip-back' : 'play-skip-forward'}
              size={15}
              color="#081c15"
            />
          </TouchableOpacity>
        </GoldBorderCard>
      </View>

      {/* Bottom Section: Volume slider + Mute button */}
      {onVolumeChange && onToggleMute && (
        <View style={[styles.volumeRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <TouchableOpacity
            style={styles.muteBtn}
            onPress={onToggleMute}
            activeOpacity={0.7}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            accessibilityLabel={
              displayMuted
                ? language === 'ar' ? 'إلغاء كتم الصوت' : language === 'en' ? 'Unmute' : 'Rétablir le son'
                : language === 'ar' ? 'كتم الصوت' : language === 'en' ? 'Mute' : 'Couper le son'
            }
          >
            <Ionicons
              name={
                displayMuted || displayVol === 0
                  ? 'volume-mute'
                  : displayVol < 0.5
                  ? 'volume-low'
                  : 'volume-high'
              }
              size={15}
              color={displayMuted ? '#EF4444' : theme.borderGold}
            />
          </TouchableOpacity>

          <View
            ref={trackRef}
            style={styles.sliderTrackWrapper}
            hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              if (w > 0) trackWidthRef.current = w;
            }}
            {...panResponder.panHandlers}
          >
            <View
              pointerEvents="none"
              style={[styles.sliderTrackBg, { backgroundColor: isDark ? 'rgba(242,231,210,0.18)' : 'rgba(0,0,0,0.08)' }]}
            >
              <View
                style={[
                  styles.sliderTrackFill,
                  {
                    width: `${displayVol * 100}%`,
                    backgroundColor: displayMuted ? theme.textMuted : theme.gold,
                  },
                ]}
              />
            </View>
            <View
              pointerEvents="none"
              style={[
                styles.sliderThumb,
                {
                  left: `${displayVol * 100}%`,
                  backgroundColor: displayMuted ? theme.textMuted : theme.gold,
                  borderColor: theme.borderGold,
                  transform: [{ scale: isDragging ? 1.25 : 1.0 }],
                },
              ]}
            />
          </View>

          <Text style={[styles.volumeText, { color: isDark ? '#f2e7d2' : theme.textSecondary }]}>
            {displayMuted
              ? (isRTL ? 'كتم' : language === 'en' ? 'Mute' : 'Muet')
              : (language === 'ar' ? `${toArabicDigits(Math.round(displayVol * 100))}٪` : `${Math.round(displayVol * 100)}%`)}
          </Text>
        </View>
      )}

      {/* Sleep Timer Modal */}
      <Modal
        visible={isSleepModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsSleepModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={22}
            glow={true}
            innerBackgroundColor={isDark ? '#1C1E22' : '#F3EFEA'}
            style={styles.timerModalCard}
            contentStyle={styles.timerModalContent}
          >
            <View style={[styles.timerModalHeader, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.timerHeaderTitleGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="moon" size={16} color={theme.gold} />
                <Text style={[styles.timerModalTitle, { color: theme.textPrimary }]}>
                  {language === 'ar' ? 'مؤقت النوم' : language === 'en' ? 'Sleep Timer' : 'Minuterie de sommeil'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsSleepModalVisible(false)}
                style={[styles.modalCloseBtn, { backgroundColor: isDark ? '#25282F' : '#EAE5DC' }]}
                accessibilityLabel={language === 'ar' ? 'إغلاق' : language === 'en' ? 'Close' : 'Fermer'}
              >
                <Ionicons name="close" size={18} color={theme.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.timerModalSub, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
              {language === 'ar'
                ? 'سيتوقف الصوت تلقائياً بعد انقضاء المدة المحددة.'
                : language === 'en'
                ? 'Audio will stop automatically after the selected duration.'
                : "L'audio s'arrêtera automatiquement au terme de la durée choisie."}
            </Text>

            <View style={styles.timerOptionsGrid}>
              {[
                { label: language === 'ar' ? '١٥ دقيقة' : '15 minutes', val: 15 },
                { label: language === 'ar' ? '٣٠ دقيقة' : '30 minutes', val: 30 },
                { label: language === 'ar' ? '٤٥ دقيقة' : '45 minutes', val: 45 },
                { label: language === 'ar' ? '٦٠ دقيقة (ساعة واحدة)' : language === 'en' ? '60 minutes (1 hour)' : '60 minutes (1 heure)', val: 60 },
                { label: language === 'ar' ? 'نهاية السورة' : language === 'en' ? 'End of surah' : 'Fin de la sourate', val: 'end_of_surah' },
                { label: language === 'ar' ? 'إيقاف المؤقت' : language === 'en' ? 'Turn off timer' : 'Désactiver le minuteur', val: null },
              ].map((opt) => {
                const isActive = sleepTimerMode === opt.val;
                return (
                  <TouchableOpacity
                    key={String(opt.val)}
                    onPress={() => {
                      onSetSleepTimer?.(opt.val as any);
                      setIsSleepModalVisible(false);
                    }}
                    style={[
                      styles.timerOptionItem,
                      isRTL && { flexDirection: 'row-reverse' },
                      {
                        backgroundColor: isActive
                          ? theme.badgeBg
                          : isDark
                          ? '#25282F'
                          : '#EAE5DC',
                        borderColor: isActive ? '#CFAE68' : (isDark ? '#2E323B' : '#E0D9CE'),
                      },
                    ]}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.timerOptionText,
                        {
                          color: isActive ? '#F2E7D2' : theme.textPrimary,
                          fontFamily: isActive ? 'Outfit_700Bold' : 'Outfit_600SemiBold',
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    {isActive && (
                      <Ionicons name="checkmark-circle" size={18} color="#F2E7D2" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </GoldBorderCard>
        </View>
      </Modal>

      {/* Ayah Picker Modal */}
      <AyahPickerModal
        visible={isAyahPickerVisible}
        surahNumber={surahNumber}
        currentAyahNumber={ayahNumber}
        onSelectAyah={(selectedAyah) => {
          onSelectAyah?.(selectedAyah);
        }}
        onClose={() => setIsAyahPickerVisible(false)}
        language={language}
      />
    </GoldBorderCard>
  );
};

const styles = StyleSheet.create({
  fullFloatingCard: {
    marginHorizontal: 14,
    marginBottom: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 12,
  },
  minimizedSideContainer: {
    backgroundColor: 'transparent',
    zIndex: 999,
  },
  minimizedGoldCard: {
    shadowColor: '#CFAE68',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.55,
    shadowRadius: 10,
    elevation: 12,
  },
  minimizedBtnInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    borderRadius: 22,
    marginHorizontal: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  surahPillCard: {
    flex: 1,
  },
  surahPillContent: {
    justifyContent: 'center',
  },
  surahPillInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    gap: 6,
  },
  surahPillText: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    flexShrink: 1,
  },
  arabicSurahPillText: {
    fontFamily: 'KFGQPCHafs',
    writingDirection: 'rtl',
  },
  ayahPillInner: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayahPillText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  closeCornerBtnInner: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  pillCard: {
    alignSelf: 'center',
  },
  pillContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 10,
    marginBottom: 6,
  },
  circleBtnCard: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignSelf: 'center',
  },
  circleBtnContent: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnCard: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignSelf: 'center',
  },
  eyeCenterBtnInner: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtnInner: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnInner: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },

  volumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#cfae68',
  },
  muteBtn: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderTrackWrapper: {
    flex: 1,
    maxWidth: 240,
    height: 22,
    justifyContent: 'center',
    position: 'relative',
  },
  sliderTrackBg: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    width: '100%',
  },
  sliderTrackFill: {
    height: '100%',
    borderRadius: 2,
  },
  sliderThumb: {
    position: 'absolute',
    top: 4,
    marginLeft: -7,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
  },
  volumeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    width: 34,
    textAlign: 'center',
  },
  compactContainer: {
    marginHorizontal: 12,
    marginBottom: 6,
    borderRadius: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  compactContent: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  compactPlayBtnInner: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactInfoCol: {
    flex: 1,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  compactSurahTitle: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  arabicSurahTitle: {
    fontFamily: 'KFGQPCHafs',
    writingDirection: 'rtl',
  },
  compactReciterSub: {
    fontSize: 10.5,
    fontFamily: 'Outfit_500Medium',
    marginTop: 1,
  },
  compactControlsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  compactIconBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactCloseBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  compactCollapseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 3,
    marginBottom: 4,
  },
  compactCollapseText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
  },
  ratePillInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
  },
  ratePillText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
  },
  sleepPillInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
  },
  sleepPillText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
  },
  navPillInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
  },
  navPillText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.70)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  timerModalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 22,
  },
  timerModalContent: {
    padding: 18,
  },
  timerModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  timerHeaderTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timerModalTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 17,
  },
  modalCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerModalSub: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12.5,
    marginBottom: 16,
    lineHeight: 18,
  },
  timerOptionsGrid: {
    gap: 8,
  },
  timerOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  timerOptionText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 14,
  },
});
