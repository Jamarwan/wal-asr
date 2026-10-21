import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Linking,
  LayoutAnimation,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { GoldBorderCard } from './GoldBorderCard';
import { SupportedLanguage } from '../lib/i18n/translations';

export interface ReligiousStudiesCardProps {
  language?: SupportedLanguage;
  scrollRef?: React.RefObject<any>;
}

interface StudyDocItem {
  id: string;
  badgeNum: number;
  titleFr: string;
  titleEn: string;
  titleAr: string;
  descFr: string;
  descEn: string;
  descAr: string;
  docxFileName: string;
  pdfFileName: string;
}

const GITHUB_RELEASES_BASE = 'https://github.com/Jamarwan/wal-asr/releases/latest/download';

const STUDY_DOCUMENTS: StudyDocItem[] = [
  {
    id: 'certitude_asr',
    badgeNum: 1,
    titleFr: "La Détermination du Début Véritable de l'’Asr",
    titleEn: 'Determination of the True Beginning of Asr Prayer',
    titleAr: 'تحديد البداية الحقيقية لوقت صلاة العصر',
    descFr: 'Hadīth de Gabriel, règle gnomonique de l\'ombre relative et rectifications doctrinales (Mithl vs Mithlayn, Isfirār).',
    descEn: 'Hadith of Gabriel, gnomonic shadow ratio rule and authoritative doctrinal reconciliations (Mithl vs Mithlayn, Isfirar).',
    descAr: 'حديث جبريل، القاعدة المزولية للظل النسبي والتصحيحات الفقهية المعتمدة (المثل، المثلين، والاصفرار).',
    docxFileName: 'Certitude_Debut_Veritable_Asr.docx',
    pdfFileName: 'Certitude_Debut_Veritable_Asr.pdf',
  },
  {
    id: 'prosternation_asal',
    badgeNum: 2,
    titleFr: 'La Prosternation des Ombres à l\'Après-Midi (Al-Âsâl)',
    titleEn: 'The Prostration of Shadows in the Afternoon (Al-Âsâl)',
    titleAr: 'سجود الظلال في الآصال (سورة الرعد 13:15)',
    descFr: 'Sourate Ar-Ra\'d (13:15), analyse étymologique d\'Al-Âsâl et la toile temporelle de l\'’Asr dans le Saint Coran.',
    descEn: 'Surah Ar-Ra\'d (13:15), lexicographical analysis of Al-Âsâl and the cosmic temporal fabric of Asr in the Holy Quran.',
    descAr: 'سورة الرعد (13:15)، التحقيق اللغوي للآصال وشبكة أوقات العصر الكونية في القرآن الكريم.',
    docxFileName: 'Prosternation_Des_Ombres_Asal_Et_Asr.docx',
    pdfFileName: 'Prosternation_Des_Ombres_Asal_Et_Asr.pdf',
  },
  {
    id: 'temps_maximums',
    badgeNum: 3,
    titleFr: 'Guide Jurisprudentiel des Temps Limites des Prières',
    titleEn: 'Jurisprudential Guide to Prayer Time Limits & Endings',
    titleAr: 'دليل الأوقات القصوى والنهائية للصلوات',
    descFr: 'Temps d\'élection (Ikhtiyār), de nécessité (Idṭirār), calcul astronomique du milieu de la nuit (Niṣf al-Layl) et règles de clôture.',
    descEn: 'Preferential times (Ikhtiyar), necessity (Idtirar), astronomical midnight (Nisf al-Layl) and prayer closing rulings.',
    descAr: 'أوقات الاختيار، أوقات الاضطرار، الحساب الفلكي الدقيق لمنتصف الليل والثلث الأخير وضوابط القضاء.',
    docxFileName: 'Temps_Maximums_Des_Prieres.docx',
    pdfFileName: 'Temps_Maximums_Des_Prieres.pdf',
  },
];

export const ReligiousStudiesCard: React.FC<ReligiousStudiesCardProps> = ({
  language = 'fr',
  scrollRef,
}) => {
  const { theme, isDark } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const isRTL = language === 'ar';
  const ctaContainerRef = useRef<View>(null);
  const ctaYRef = useRef<number>(0);

  const toggleExpand = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const willExpand = !expanded;
    setExpanded(willExpand);

    if (willExpand && scrollRef?.current) {
      setTimeout(() => {
        try {
          if (ctaYRef.current > 0) {
            scrollRef.current?.scrollTo({
              y: Math.max(0, ctaYRef.current - 12),
              animated: true,
            });
          }
        } catch (_) {}
      }, 80);
    }
  };

  const handleCollapseToCTA = () => {
    Haptics.selectionAsync().catch(() => {});

    const doScroll = (y: number) => {
      if (scrollRef?.current) {
        scrollRef.current.scrollTo({ y: Math.max(0, y - 16), animated: true });
      }
    };

    if (scrollRef?.current && ctaContainerRef.current) {
      try {
        ctaContainerRef.current.measureLayout(
          scrollRef.current as any,
          (_left, top) => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setExpanded(false);
            doScroll(top);
            setTimeout(() => doScroll(top), 80);
            setTimeout(() => doScroll(top), 250);
          },
          () => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setExpanded(false);
            if (ctaYRef.current > 0) {
              doScroll(ctaYRef.current);
            }
          }
        );
      } catch (_e) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpanded(false);
        if (ctaYRef.current > 0) {
          doScroll(ctaYRef.current);
        }
      }
    } else {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setExpanded(false);
    }
  };

  const handleDownload = async (fileName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const url = `${GITHUB_RELEASES_BASE}/${fileName}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        await Linking.openURL('https://github.com/Jamarwan/wal-asr/releases');
      }
    } catch (e) {
      console.warn('[ReligiousStudiesCard] Erreur ouverture URL:', e);
      Linking.openURL('https://github.com/Jamarwan/wal-asr/releases').catch(() => {});
    }
  };



  return (
    <View
      ref={ctaContainerRef}
      onLayout={(e) => {
        ctaYRef.current = e.nativeEvent.layout.y;
      }}
      style={styles.container}
    >
      {/* ── CTA BOUTON GOLD BORDER (Sans icône) ── */}
      <GoldBorderCard
        borderWidth={1.5}
        borderRadius={10}
        angle="horizontal"
        innerBackgroundColor={isDark ? theme.card : theme.badgeBg}
      >
        <TouchableOpacity
          style={[styles.ctaBtnContent, isRTL && { flexDirection: 'row-reverse' }]}
          onPress={toggleExpand}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.ctaBtnText,
              {
                color: isDark ? theme.emerald : '#f2e7d2',
                textAlign: isRTL ? 'right' : 'left',
              },
            ]}
            numberOfLines={1}
          >
            {language === 'ar'
              ? 'الدراسات والتوثيق'
              : language === 'en'
              ? 'Studies & Documentation'
              : 'Études & Documentation'}
          </Text>
          <Feather
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={isDark ? theme.gold : '#f2e7d2'}
          />
        </TouchableOpacity>
      </GoldBorderCard>

      {/* ── CONTENU DÉPLOYABLE DYNAMIQUE ── */}
      {expanded && (
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={18}
          angle="diagonal"
          innerBackgroundColor={theme.card}
          contentStyle={styles.expandedContent}
          style={{ marginTop: 6 }}
        >
          {/* En-tête */}
          <Text
            style={[
              styles.sectionHeader,
              { color: theme.textPrimary },
              isRTL && { textAlign: 'right' },
            ]}
          >
            {language === 'ar'
              ? 'الدراسات الفقهية والأبحاث المزولية التوثيقية'
              : language === 'en'
              ? 'DOCTRINAL STUDIES & GNOMONIC RESEARCH'
              : 'ÉTUDES DOCTRINALES & RECHERCHES GNOMONIQUES'}
          </Text>

          <Text
            style={[
              styles.introSub,
              { color: theme.textSecondary },
              isRTL && { textAlign: 'right' },
            ]}
          >
            {language === 'ar'
              ? 'وثائق علمية محققة تفصل الأصول النصية والفيزيائية لحسابات المواقيت، متاحة للتحميل والمشاركة بصيغتي Word و PDF :'
              : language === 'en'
              ? 'Authoritative scientific and liturgical research papers detailing prayer gnomonics, available for direct download in Word and PDF formats:'
              : 'Documents scientifiques et liturgiques détaillant les fondements scripturaires et gnomoniques de Wal-Asr, téléchargeables en Word et PDF :'}
          </Text>

          <View style={[styles.sectionDivider, { backgroundColor: theme.line }]} />

          {/* Liste des 3 documents */}
          {STUDY_DOCUMENTS.map((doc) => {
            const docTitle =
              language === 'ar' ? doc.titleAr : language === 'en' ? doc.titleEn : doc.titleFr;
            const docDesc =
              language === 'ar' ? doc.descAr : language === 'en' ? doc.descEn : doc.descFr;

            return (
              <View key={doc.id} style={styles.docBlock}>
                {/* Ligne Titre avec Numérotation */}
                <View style={[styles.docHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text
                    style={[
                      styles.docBadgeText,
                      { color: isDark ? theme.gold : theme.emerald },
                    ]}
                  >
                    {doc.badgeNum}.
                  </Text>
                  <Text
                    style={[
                      styles.docTitleText,
                      { color: theme.textPrimary, flex: 1 },
                      isRTL && { textAlign: 'right' },
                    ]}
                  >
                    {docTitle}
                  </Text>
                </View>

                {/* Description courte */}
                <Text
                  style={[
                    styles.docDescText,
                    { color: theme.textSecondary },
                    isRTL && { textAlign: 'right' },
                  ]}
                >
                  {docDesc}
                </Text>

                {/* Boutons d'Action Texte Purs (DOCX, PDF, Partager - Zéro Icône) */}
                <View
                  style={[
                    styles.actionsRow,
                    isRTL && { flexDirection: 'row-reverse' },
                  ]}
                >
                  {/* Bouton Télécharger DOCX */}
                  <TouchableOpacity
                    style={[
                      styles.actionBtn,
                      {
                        backgroundColor: isDark ? 'rgba(0, 121, 142, 0.15)' : 'rgba(0, 121, 142, 0.08)',
                        borderColor: isDark ? 'rgba(0, 121, 142, 0.4)' : '#00798E',
                      },
                    ]}
                    onPress={() => handleDownload(doc.docxFileName)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.actionBtnText,
                        { color: isDark ? '#4DB6AC' : '#00798E' },
                      ]}
                    >
                      DOCX
                    </Text>
                  </TouchableOpacity>

                  {/* Bouton Télécharger PDF */}
                  <TouchableOpacity
                    style={[
                      styles.actionBtn,
                      {
                        backgroundColor: isDark ? 'rgba(15, 77, 68, 0.25)' : 'rgba(15, 77, 68, 0.08)',
                        borderColor: isDark ? theme.gold : theme.emerald,
                      },
                    ]}
                    onPress={() => handleDownload(doc.pdfFileName)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.actionBtnText,
                        { color: isDark ? theme.gold : theme.emerald },
                      ]}
                    >
                      PDF
                    </Text>
                  </TouchableOpacity>


                </View>
              </View>
            );
          })}

          {/* Bouton pour replier avec retour fluide au CTA */}
          <TouchableOpacity
            onPress={handleCollapseToCTA}
            style={[styles.collapseBottomBtn, { borderColor: theme.line }]}
            activeOpacity={0.7}
          >
            <Text style={[styles.collapseBottomText, { color: isDark ? theme.gold : theme.emerald }]}>
              {language === 'ar' ? '▲ إغلاق الدراسات والتوثيق' : language === 'en' ? '▲ Collapse Documentation' : '▲ Réduire la documentation'}
            </Text>
          </TouchableOpacity>
        </GoldBorderCard>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingHorizontal: 0,
    marginTop: 4,
    marginBottom: 6,
  },
  ctaBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  ctaBtnText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    flex: 1,
    marginHorizontal: 8,
  },
  expandedContent: {
    padding: 16,
    gap: 12,
  },
  sectionHeader: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  introSub: {
    fontSize: 12,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 18,
  },
  sectionDivider: {
    height: 1,
    marginVertical: 2,
  },
  docBlock: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(207, 174, 104, 0.15)',
    gap: 6,
  },
  docHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  docBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docBadgeText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  docTitleText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    lineHeight: 18,
  },
  docDescText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 16,
    paddingLeft: 28,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 28,
    marginTop: 4,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  actionBtnIconOnly: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  collapseBottomBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginTop: 10,
    borderTopWidth: 1,
  },
  collapseBottomText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
  },
});
