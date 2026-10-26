---
name: walasr-verse-cards
description: >-
  Guide d'architecture, anatomie visuelle, typographie, moteur audio et règles de conception
  des cartes thématiques autour des versets du St Coran dans Wal-Asr (bouton audio Or Wal-Asr 7-stops,
  GoldBorderCard, police sacrée KFGQPCHafs, Outfit, VerseShareModal, useQuranAudio, gestion RTL).
---

# Conception des Cartes de Versets du St Coran · Wal-Asr

Ce skill établit le standard d'ingénierie et de design pour toutes les cartes thématiques autour des versets du St Coran dans **Wal-Asr (العَصْر)** (cartes astronomiques, météorologiques, Qibla, éphémérides, verset du jour, etc.).

Toute nouvelle carte de verset ou refonte d'une carte existante **doit impérativement respecter cette anatomie, ce schéma de couleurs et ces règles audio**.

---

## Quand utiliser ce skill

- Création d'une nouvelle carte thématique mettant en avant un verset du St Coran (ex. : Lune, Soleil, Météo, Qibla, Étoiles, Temps).
- Mise à jour ou refactorisation d'une carte de verset existante.
- Harmonisation du lecteur audio ou des actions de verset (Play, Lire dans le St Coran, Partage).
- Résolution de problèmes d'alignement, d'espacement (margins) ou de typographie sur les versets.

---

## 1. Anatomie Standardisée de la Carte de Verset

```
┌──────────────────────────────────────────────────────────────┐
│  GoldBorderCard (borderWidth: 1.5, inner: theme.card)        │
│                                                              │
│  ﴿ وَمِنْ ءَايَٰتِهِ ٱلَّيْلُ وَٱلنَّهَارُ وَٱلشَّمْسُ وَٱلْقَمَرُ ... ﴾       │ <- KFGQPCHafs, 21px, theme.textPrimary
│                                                              │
│  « Parmi Ses merveilles sont la nuit et le jour... »         │ <- Outfit Italic, 13.5px, theme.textSecondary
│                                                              │
│ ──────────────────────────────────────────────────────────── │ <- borderTop: 1, theme.line
│  Sourate Fussilat · 41:37                  [ ▶ ]  [ 📖 ]  [ 🔗 ] │ <- Footer avec actions
│  (Outfit Bold / theme.gold)                (OR)   (Card) (Card)│
└──────────────────────────────────────────────────────────────┘
```

---

## 2. Les 5 Piliers Anatomiques

### A. L'Enveloppe Externe (`GoldBorderCard`)
- **Composant** : [`GoldBorderCard`](file:///c:/Users/AI_SSE/wal-asr/src/components/GoldBorderCard.tsx)
- **Bordure** : `borderWidth={1.5}`, `borderRadius={18}`, `angle="diagonal"`
- **Fond intérieur** : `innerBackgroundColor={theme.card}` (**JAMAIS transparent ni rgba**)
- **Padding intérieur** : `16px` uniforme (`contentStyle={styles.tileContent}`)
- **Marges extérieures** : `marginHorizontal: 16`, `marginTop: 16`, `marginBottom: 0` (éviter d'empiler des `marginBottom: 26` avec des `marginTop: 26` qui créent un vide).

### B. La Calligraphie Arabe Sacrée
- **Police** : `fontFamily: 'KFGQPCHafs'` (King Fahd Glorious Quran Printing Complex)
- **Encadrement** : Toujours entouré des signes de citation traditionnels du St Coran : `﴿ {ARABIC_TEXT} ﴾`
- **Typographie** :
  - `fontSize: 21`
  - `lineHeight: 38`
  - `textAlign: 'center'`
  - `writingDirection: 'rtl'`
  - `color: theme.textPrimary`
- **Conteneur** : `paddingVertical: 6`, `alignItems: 'center'`

### C. La Traduction Contextuelle
- **Police** : `fontFamily: 'Outfit_400Regular'`
- **Encadrement** : Toujours encadré de guillemets français : `« {TRANSLATION} »`
- **Typographie** :
  - `fontSize: 13.5`
  - `lineHeight: 20`
  - `textAlign: 'center'`
  - `fontStyle: 'italic'`
  - `color: theme.textSecondary`
- **Multilinguisme** : Sélection dynamique selon `language` (`fr` par défaut, `en`, ou masque si `ar`).

### D. Le Liseré & La Référence
- **Liseré de séparation** :
  - `borderTopWidth: 1`
  - `borderTopColor: theme.line`
  - `marginTop: 10`, `paddingTop: 10`
- **Nom de sourate** : `fontFamily: 'Outfit_700Bold'`, `fontSize: 13`, `color: theme.gold`
- **Numérotation** : `fontFamily: 'Outfit_500Medium'`, `fontSize: 12`, `color: theme.textMuted` (ex: `· 41:37` ou en chiffres arabes `toArabicDigits` si RTL).

### E. Le Groupe d'Actions (3 Mini-Boutons)
Chaque bouton utilise un mini `GoldBorderCard` (`borderWidth: 1`, `borderRadius: 16`, dimensions `32x32px`) :

1. **Bouton 1 : Lecture Audio (Signature Or Wal-Asr)**
   - `innerGradient={true}` (Dégradé Or 7 stops extrait du logo)
   - `glow={isPlaying}` (Aura lumineuse dorée active pendant la récitation)
   - Icône `Ionicons` :
     - `name={isLoading ? 'reload' : isPlaying ? 'pause' : 'play'}`
     - `size={14}`
     - `color="#081c15"` (**Noir émeraude profond** pour un contraste absolu sur le fond doré)
     - Décalage optique : `!isPlaying && !isLoading ? { marginLeft: 1 } : undefined`
2. **Bouton 2 : Ouvrir dans le St Coran (`book-outline`)**
   - Conditionné par `onOpenQuranToAyah`
   - `innerBackgroundColor={theme.cardAlt}`
   - Icône : `color={theme.textPrimary}`
3. **Bouton 3 : Partager le Verset (`share-social-outline`)**
   - Ouvre [`VerseShareModal`](file:///c:/Users/AI_SSE/wal-asr/src/components/quran/VerseShareModal.tsx)
   - `innerBackgroundColor={theme.cardAlt}`
   - Icône : `color={theme.textPrimary}`

---

## 3. Règle d'Or Audio : Le Bouton "Or Wal-Asr"

Le bouton d'écoute des versets du St Coran dans Wal-Asr doit **obligatoirement** utiliser le fini métallique doré officiel.

```tsx
<GoldBorderCard
  borderWidth={1}
  borderRadius={16}
  angle="diagonal"
  glow={isPlaying}
  innerGradient={true}
>
  <TouchableOpacity
    style={styles.iconActionBtn}
    onPress={handlePlayToggle}
    activeOpacity={0.75}
    accessibilityLabel={isPlaying ? 'Pause' : 'Écouter le verset'}
  >
    <Ionicons
      name={isLoading ? 'reload' : isPlaying ? 'pause' : 'play'}
      size={14}
      color="#081c15"
      style={!isPlaying && !isLoading ? { marginLeft: 1 } : undefined}
    />
  </TouchableOpacity>
</GoldBorderCard>
```

> [!IMPORTANT]
> - Ne **JAMAIS** mettre un fond plat ou uni (`theme.gold` ou `theme.badgeBg`) dans le bouton audio.
> - Toujours renseigner `innerGradient={true}` et `color="#081c15"`.
> - Activer `glow={isPlaying}` pour un feedback visuel vivant pendant la récitation.

---

## 4. Intégration du Moteur Audio (`useQuranAudio`)

La carte doit se synchroniser dynamiquement avec le lecteur global de l'application via le hook [`useQuranAudio`](file:///c:/Users/AI_SSE/wal-asr/src/quran/useQuranAudio.ts) :

```typescript
const quranAudio = useQuranAudio();

const isThisVerseCurrent =
  quranAudio.surahNumber === SURAH_NUMBER &&
  quranAudio.ayahNumber === AYAH_NUMBER;

const isPlaying =
  isPlayingProp !== undefined
    ? isPlayingProp
    : (quranAudio.isPlaying && isThisVerseCurrent);

const isLoading = isThisVerseCurrent && quranAudio.isLoading;

const handlePlayToggle = () => {
  if (onPlayAyah) {
    onPlayAyah(SURAH_NUMBER, AYAH_NUMBER);
  } else {
    quranAudio.togglePlaySingleAyah(SURAH_NUMBER, AYAH_NUMBER);
  }
};
```

---

## 5. Template de Composant Réutilisable

Voici le modèle de code complet à dupliquer pour toute nouvelle carte de verset thématique :

```tsx
import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { GoldBorderCard } from './GoldBorderCard';
import { VerseShareModal } from './quran/VerseShareModal';
import { useQuranAudio } from '../quran/useQuranAudio';

const SURAH_NUMBER = 10;
const AYAH_NUMBER = 5;

const ARABIC_TEXT =
  'هُوَ ٱلَّذِى جَعَلَ ٱلشَّمْسَ ضِيَآءًۭ وَٱلْقَمَرَ نُورًۭا وَقَدَّرَهُۥ مَنَازِلَ لِتَعْلَمُوا۟ عَدَدَ ٱلسِّنِينَ وَٱلْحِسَابَ ۚ مَا خَلَقَ ٱللَّهُ ذَٰلِكَ إِلَّا بِٱلْحَقِّ ۚ يُفَصِّلُ ٱلْـَٔايَٰتِ لِقَوْمٍۢ يَعْلَمُونَ';

const TRANSLATION_FR =
  'C\'est Lui qui a fait du soleil une clarté et de la lune une lumière, et Il en a déterminé les phases afin que vous sachiez le nombre des années et le calcul du temps.';

const TRANSLATION_EN =
  'It is He who made the sun a shining light and the moon a derived light and determined for it phases - that you may know the number of years and account [of time].';

export interface ThematicVerseCardProps {
  onOpenQuranToAyah?: (surahNumber: number, ayahNumber: number) => void;
  onPlayAyah?: (surahNumber: number, ayahNumber: number) => void;
  isPlaying?: boolean;
  language?: string;
  style?: any;
}

export const ThematicVerseCard: React.FC<ThematicVerseCardProps> = ({
  onOpenQuranToAyah,
  onPlayAyah,
  isPlaying: isPlayingProp,
  language = 'fr',
  style,
}) => {
  const { theme } = useTheme();
  const [shareModalVisible, setShareModalVisible] = useState<boolean>(false);
  const quranAudio = useQuranAudio();

  const isRTL = language === 'ar';

  const isThisVerseCurrent =
    quranAudio.surahNumber === SURAH_NUMBER &&
    quranAudio.ayahNumber === AYAH_NUMBER;

  const isPlaying =
    isPlayingProp !== undefined
      ? isPlayingProp
      : (quranAudio.isPlaying && isThisVerseCurrent);

  const isLoading = isThisVerseCurrent && quranAudio.isLoading;

  const handlePlayToggle = () => {
    if (onPlayAyah) {
      onPlayAyah(SURAH_NUMBER, AYAH_NUMBER);
    } else {
      quranAudio.togglePlaySingleAyah(SURAH_NUMBER, AYAH_NUMBER);
    }
  };

  return (
    <>
      <View style={[styles.card, style]}>
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={18}
          angle="diagonal"
          innerBackgroundColor={theme.card}
          contentStyle={styles.tileContent}
        >
          {/* Verset Arabe */}
          <View style={styles.arabicBox}>
            <Text style={[styles.arabicText, { color: theme.textPrimary }]}>
              ﴿ {ARABIC_TEXT} ﴾
            </Text>
          </View>

          {/* Traduction */}
          <View style={styles.translationBox}>
            <Text style={[styles.translationText, { color: theme.textSecondary }]}>
              « {language === 'en' ? TRANSLATION_EN : TRANSLATION_FR} »
            </Text>
          </View>

          {/* Ligne de Pied : Référence & Actions */}
          <View style={[styles.footerRow, { borderTopColor: theme.line }, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.refGroup, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.refSurah, { color: theme.gold }]}>
                {language === 'ar' ? 'سورة يونس' : 'Sourate Yunus'}
              </Text>
              <Text style={[styles.refAyah, { color: theme.textMuted }]}>
                · {SURAH_NUMBER}:{AYAH_NUMBER}
              </Text>
            </View>

            <View style={styles.actionsGroup}>
              {/* Bouton Audio Or Wal-Asr */}
              <GoldBorderCard
                borderWidth={1}
                borderRadius={16}
                angle="diagonal"
                glow={isPlaying}
                innerGradient={true}
              >
                <TouchableOpacity
                  style={styles.iconActionBtn}
                  onPress={handlePlayToggle}
                  activeOpacity={0.75}
                  accessibilityLabel={isPlaying ? 'Pause' : 'Écouter le verset'}
                >
                  <Ionicons
                    name={isLoading ? 'reload' : isPlaying ? 'pause' : 'play'}
                    size={14}
                    color="#081c15"
                    style={!isPlaying && !isLoading ? { marginLeft: 1 } : undefined}
                  />
                </TouchableOpacity>
              </GoldBorderCard>

              {/* Bouton Consulter dans le St Coran */}
              {onOpenQuranToAyah && (
                <GoldBorderCard
                  borderWidth={1}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={theme.cardAlt}
                >
                  <TouchableOpacity
                    style={styles.iconActionBtn}
                    onPress={() => onOpenQuranToAyah(SURAH_NUMBER, AYAH_NUMBER)}
                    activeOpacity={0.75}
                    accessibilityLabel="Lire dans le St Coran"
                  >
                    <Ionicons name="book-outline" size={14} color={theme.textPrimary} />
                  </TouchableOpacity>
                </GoldBorderCard>
              )}

              {/* Bouton Partager */}
              <GoldBorderCard
                borderWidth={1}
                borderRadius={16}
                angle="diagonal"
                innerBackgroundColor={theme.cardAlt}
              >
                <TouchableOpacity
                  style={styles.iconActionBtn}
                  onPress={() => setShareModalVisible(true)}
                  activeOpacity={0.75}
                  accessibilityLabel="Partager le verset"
                >
                  <Ionicons name="share-social-outline" size={14} color={theme.textPrimary} />
                </TouchableOpacity>
              </GoldBorderCard>
            </View>
          </View>
        </GoldBorderCard>
      </View>

      {/* Modal de Partage */}
      <VerseShareModal
        visible={shareModalVisible}
        surahNumber={SURAH_NUMBER}
        ayahNumber={AYAH_NUMBER}
        arabicText={ARABIC_TEXT}
        translationFr={TRANSLATION_FR}
        translationEn={TRANSLATION_EN}
        onClose={() => setShareModalVisible(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 0,
  },
  tileContent: {
    padding: 16,
  },
  arabicBox: {
    paddingVertical: 6,
    alignItems: 'center',
  },
  arabicText: {
    fontFamily: 'KFGQPCHafs',
    fontSize: 21,
    lineHeight: 38,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  translationBox: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  translationText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    borderTopWidth: 1,
    paddingTop: 10,
  },
  refGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  refSurah: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 13,
  },
  refAyah: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconActionBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
```

---

## 6. Inventaire des Cartes de Versets dans Wal-Asr

| Composant | Référence | Thème | Emplacement dans l'app |
| :--- | :--- | :--- | :--- |
| [`CelestialVerseCard`](file:///c:/Users/AI_SSE/wal-asr/src/components/CelestialVerseCard.tsx) | Fussilat 41:37 | Soleil & Lune, Signes cosmiques | Écran Soleil / Ciel |
| [`YunusVerseCard`](file:///c:/Users/AI_SSE/wal-asr/src/components/YunusVerseCard.tsx) | Yunus 10:5 | Clarté et Lumière des astres | Écran Lune / Ciel |
| [`FurqanVerseCard`](file:///c:/Users/AI_SSE/wal-asr/src/components/FurqanVerseCard.tsx) | Al-Furqan 25:45 | Déploiement de l'ombre | Écran Soleil / Heures de prière |
| [`WeatherVerseCard`](file:///c:/Users/AI_SSE/wal-asr/src/components/WeatherVerseCard.tsx) | Al-Baqarah 2:265 | Météo, Ondée et Pluie | Écran Météo |
| [`QiblaVerseCard`](file:///c:/Users/AI_SSE/wal-asr/src/components/QiblaVerseCard.tsx) | Al-Baqarah 2:144 | Direction de la Mosquée Sacrée | Écran Qibla & Kaaba |
| [`TaamudSunQiblaCard`](file:///c:/Users/AI_SSE/wal-asr/src/components/TaamudSunQiblaCard.tsx) | Al-Baqarah 2:144 | Alignement zénithal Ta'amud | Écran Qibla / Kaaba |
| [`VerseOfTheDayCard`](file:///c:/Users/AI_SSE/wal-asr/src/components/quran/VerseOfTheDayCard.tsx) | Dynamique | Verset quotidien inspirant | Dashboard & Accueil du St Coran |

---

## 7. Checklist Inviolable de Conception

Avant de livrer ou merger une carte de verset, valider chaque point :

- [ ] **Bouton Play en Or Wal-Asr** : `innerGradient={true}` et icône `color="#081c15"`.
- [ ] **Aura de Lecture** : `glow={isPlaying}` sur le `GoldBorderCard` du bouton play.
- [ ] **Police Arabe Sacrée** : `fontFamily: 'KFGQPCHafs'` avec guillemets `﴿ ... ﴾`.
- [ ] **Fond Opaque** : `innerBackgroundColor={theme.card}` (aucun fond transparent sous `GoldBorderCard`).
- [ ] **Partage Opérationnel** : `VerseShareModal` branché sur le bouton de partage.
- [ ] **RTL Supporté** : `writingDirection: 'rtl'` pour l'arabe et `flexDirection: 'row-reverse'` sur le footer si `language === 'ar'`.
- [ ] **Espacement Propre** : Pas de marges excessives (`marginBottom: 0` avec `marginTop: 16` standard).
