# ⚜️ Charte Graphique Officielle · Wal-Asr (العَصْر)

> **Version :** 3.0 (Édition Définitive & Guide Technique de Configuration)  
> **Date de référence :** Octobre 2026  
> **Auteur & Direction Artistique :** Jamarwan  
> **Application :** Wal-Asr — Horaires de prière, astronomie céleste & St Coran

---

## 1. Philosophie Visuelle & ADN de Marque

L'identité visuelle de **Wal-Asr** repose sur l'harmonie intemporelle entre **spiritualité sacrée**, **rigueur astronomique** et **élégance contemporaine haut de gamme**. Elle s'articule autour de quatre piliers chromatiques fondateurs :

* **Le Mihrab & la Pierre Sacrée** : Évoqués par le **Crème Wal-Asr** ("#F2E7D2"), couleur minérale noble, chaleureuse et apaisante, utilisée pour la calligraphie, les icônes sur fonds d'accent et les textes de haute lisibilité.
* **La Précision & la Clarté Diurne (Mode Clair)** : Incarnées par le **Bleu Pétrole** ("#00798E"), signature du mode clair, inspiré de l'océan zénithal et de la sérénité diurne (utilisé pour les boutons actifs, pastilles, badges et surlignage de récitation).
* **La Nuit & le Recueillement (Mode Sombre)** : Symbolisées par l'**Émeraude Nocturne** ("#0F4D44"), vert islamique profond, majestueux et propice à la dévotion (utilisé pour les boutons actifs, pastilles, badges et surlignage de récitation).
* **Le Rayonnement Céleste** : Matérialisé par l'**Or Métallique Wal-Asr** ("WALASR_GOLD_PALETTE"), un dégradé luxueux extrait du logo officiel avec reflets zénithaux spéculaires et ombres de bronze profond à 7 paliers.

---

## 2. Logos Officiels & Fichiers Sources

Les logos sont stockés sous forme vectorielle pure dans [`assets/walasr_branding/SVG/logos/`](file:///c:/Users/AI_SSE/wal-asr/assets/walasr_branding/SVG/logos) :

| Fichier SVG | Nom officiel | Teinte dominante | Usage privilégié |
| :--- | :--- | :--- | :--- |
| **`01_walasr-logo-cream.svg`** | Logo Crème | "#F2E7D2" | Bannière céleste de l'application (jour, pluie, nuit), fonds sombres, splash screen |
| **`02_walasr-logo-emrauld.svg`** | Logo Émeraude | "#0F4D44" | Documents institutionnels, fond clair émeraude |
| **`03_walasr-logo-gold.svg`** | Logo Or Métallique | Dégradé 7 stops | **Référence absolue du doré Wal-Asr**, bannières premium, icônes d'app |
| **`04_walasr-logo-petrol.svg`** | Logo Bleu Pétrole | "#00798E" | Interfaces et cartes sur fond clair (Onboarding, À Propos mode clair, documents officiels jour) |

### Typographie Arabe du Titre :
* **Texte :** `العَصْر` (Al-Asr)
* **Graisse :** `Outfit_900Black` / Calligraphie sacrée
* **Bannière Céleste (tous temps) :** "#F2E7D2" (Crème) | **Fonds clairs applicatifs :** "#00798E" (Bleu Pétrole)

---

## 3. Le Thème Doré Métallique Officiel

Le doré de Wal-Asr **n'est pas une couleur unie plate**. C'est un dégradé métallique directionnel à 7 points d'arrêt reproduisant la réflexion de la lumière sur l'or poli.

### 📐 Formule Mathématique du Dégradé (`WALASR_GOLD_PALETTE`) :
Fichier source : [`src/components/GoldBorderCard.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/GoldBorderCard.tsx#L15-L31)

```typescript
export const WALASR_GOLD_PALETTE = {
  colors: [
    '#835e24', // 0.00 : Or bronze profond (ombre métallique riche)
    '#b18336', // 0.16 : Or chaud satiné
    '#cfae68', // 0.34 : Or clair rayonnant
    '#f8e8ac', // 0.51 : Éclat d'or blanc (reflet spéculaire zénithal)
    '#d4b672', // 0.69 : Or doux
    '#bb8b39', // 0.84 : Or ambré chaud
    '#835e24', // 1.00 : Or bronze profond (fermeture de l'ombre)
  ] as const,
  locations: [0.00, 0.16, 0.34, 0.51, 0.69, 0.84, 1.00] as const,
  // Couleurs dérivées pour texte et détails unitaires :
  specular: '#F8E8AC', // Reflet blanc doré zénithal
  radiant:  '#CFAE68', // Or rayonnant principal
  warm:     '#B18336', // Or chaud intermédiaire
  deep:     '#835E24', // Bronze profond
};
```

### 💫 Propriétés Spéculaires & Effet Halo (`glow={true}`) :
* **Bordure standard :** `borderWidth: 1.5`
* **Halo lumineux (`glow={true}`) :**
  * `shadowColor: '#CFAE68'`
  * `shadowOffset: { width: 0, height: 2 }`
  * `shadowOpacity: 0.35`
  * `shadowRadius: 8`
  * `elevation: 4` (Android)

---

## 4. Nuancier & Palettes Complètes

### A. Les 4 Piliers Chromatiques Fondateurs :
| Teinte | Hex | RVB | Rôle Majeur |
| :--- | :--- | :--- | :--- |
| **Crème Wal-Asr** | "#F2E7D2" | `(242, 231, 210)` | Pierre du Mihrab, textes sur fonds émeraude/pétrole, calligraphie |
| **Bleu Pétrole** | "#00798E" | `(0, 121, 142)` | Signature Mode Clair (pastilles, badges, fonds d'action, surlignage) |
| **Émeraude** | "#0F4D44" | `(15, 77, 68)` | Signature Mode Sombre (pastilles, badges, fonds d'action, surlignage) |
| **Or Métallique** | *Gradient 7 stops* | *Voir section 3* | Lisérés de cartes, reflets, cadres, bannières |

---

### B. Mode Sombre (Dark Mode) :
Fichier source : [`src/theme/colors.ts` -> `DarkColors`](file:///c:/Users/AI_SSE/wal-asr/src/theme/colors.ts#L4-L40)

| Jeton de thème | Valeur HEX | Description / Usage |
| :--- | :--- | :--- |
| `theme.bg` | "#121316" | **Arrière-plan global de l'app** (noir obsidienne profond et chaud) |
| `theme.card` | "#1C1E22" | **Fond de carte principal sombre** (cartes prières, cadran, conteneurs) |
| `theme.cardAlt` | "#25282F" | **Fond de tuiles et blocs internes** (cartes inactives, sous-blocs) |
| `theme.cardBorder` | "#2E323B" | Bordure interne discrète de séparation |
| `theme.textPrimary` | "#F2E7D2" | **Texte principal Crème Wal-Asr** (lisibilité et douceur optique) |
| `theme.textSecondary`| "#C5BEB3" | Texte secondaire crème atténué |
| `theme.textMuted` | "#8E887E" | Textes d'indications et de détails discrets |
| `theme.emerald` | "#46A081" | Accent émeraude clair sur fond noir |
| `theme.badgeBg` | "#0F4D44" | **Fond d'accent signature sombre** (boutons actifs, verset récité, onglets) |
| `theme.sectionBadgeBg` | "#0F4D44" | Fond des badges de section et capsules |
| `theme.sectionBadgeText` | "#F2E7D2" | Texte crème sur badge de section |
| `theme.borderGold` | "#CFAE68" | Bordure or rayonnant (`WALASR_GOLD_PALETTE.radiant`) |
| `theme.modalOverlay` | `rgba(0, 0, 0, 0.80)` | Voile sombre des modals |

---

### C. Mode Clair (Light Mode) :
Fichier source : [`src/theme/colors.ts` -> `LightColors`](file:///c:/Users/AI_SSE/wal-asr/src/theme/colors.ts#L42-L79)

| Jeton de thème | Valeur HEX | Description / Usage |
| :--- | :--- | :--- |
| `theme.bg` | "#FAF7F2" | **Arrière-plan global de l'app** (blanc ivoire clair minéral) |
| `theme.card` | "#F3EFEA" | **Fond unifié de toutes les cartes** (pierre de sable douce) |
| `theme.cardAlt` | "#F3EFEA" | Fond pierre doux pour sous-cartes et concordances |
| `theme.cardBorder` | "#E5E0D8" | Ligne de démarcation subtile interne |
| `theme.textPrimary` | "#1A1814" | Texte principal fort (anthracite chaud minéral) |
| `theme.textSecondary`| "#475569" | Texte secondaire et labels |
| `theme.textMuted` | "#6B6660" | Textes tertiaires et métriques discrètes |
| `theme.emerald` | "#00798E" | **Accent principal jour (Bleu Pétrole Wal-Asr)** |
| `theme.emeraldLight`| "#0097B2" | Surbrillance et accents interactifs |
| `theme.badgeBg` | "#00798E" | **Fond d'accent signature clair** (boutons actifs, verset récité, onglets) |
| `theme.sectionBadgeBg` | "#00798E" | Fond des badges de section et capsules |
| `theme.sectionBadgeText` | "#F2E7D2" | Texte crème sur badge de section |
| `theme.borderGold` | "#CFAE68" | Bordure or rayonnant |
| `theme.modalOverlay` | `rgba(26, 24, 20, 0.45)` | Voile translucide chaud des modals |

---

## 5. Typographie & Règles Textuelles

### Polices Officielles de l'Application :
1. **Outfit** (`@expo-google-fonts/outfit`) : Typographie latine moderne et chiffres.
   - `Outfit_900Black` : Titres d'impact majeurs (ex: Heure de prière zénithale `fontSize: 28`).
   - `Outfit_700Bold` : Titres de sections, boutons d'action majeurs, badges d'état.
   - `Outfit_600SemiBold` : Sous-titres, étiquettes de métriques, éléments de navigation.
   - `Outfit_500Medium` : Valeurs numériques de données, descriptions courtes.
   - `Outfit_400Regular` : Textes de lecture continue.
2. **AmiriQuran** (`assets/fonts/AmiriQuran.ttf`) : Calligraphie du St Coran pour les en-têtes, numéros de pages orientaux et ornementations.
3. **KFGQPCHafs** / **QCF2xxx** : Polices vectorielles vectorisées officielles du Complexe du Roi Fahd (Médine) pour le Mushaf 15 lignes.

### Règles d'Or Typographiques :
1. **Chiffres et Heures** : Toujours utiliser `fontVariant: ['tabular-nums']` avec un padding de sécurité horizontal (`paddingRight: 6`) et `letterSpacing: 0` afin d'éviter toute troncature du glyphe droit sur Android.
2. **Texte sur Remplissages Signature ("#00798E" ou "#0F4D44")** : Toujours appliquer le **Crème Wal-Asr** ("#F2E7D2"), jamais de blanc pur ou de gris.

---

## 6. Cartographie Complète des Fichiers & Composants

L'ensemble des fichiers concernés par l'application du thème Wal-Asr sont répertoriés ci-dessous avec leur chemin et leur méthode de configuration :

```
wal-asr/
├── src/
│   ├── theme/
│   │   ├── colors.ts                     # Définition des jetons DarkColors, LightColors et WALASR_GOLD_PALETTE
│   │   └── ThemeContext.tsx              # Hook useTheme(), Provider et détection auto/sombre/clair
│   ├── components/
│   │   ├── GoldBorderCard.tsx            # Conteneur maître avec bordure dégradée or et glow
│   │   ├── TabBar.tsx                    # Barre de navigation flottante 3D (fond #0F4D44 / #00798E)
│   │   ├── HeaderShortcutPill.tsx        # Capsule raccourcis (Qibla, Langue, Thème, Réglages)
│   │   ├── OnboardingFlow.tsx            # Écran d'accueil/onboarding, CTA flottant et cartes prières
│   │   ├── PrayerCard.tsx                # Carte de prière active/inactive
│   │   └── quran/
│   │       ├── QuranModal.tsx            # Modale principale du St Coran, barre supérieure, navigation et contrôles
│   │       ├── AyahCard.tsx              # Vue Verset par verset (surlignage récitation, badges juz/hizb)
│   │       ├── VerseOfTheDayCard.tsx     # Carte Verset du Jour avec bordure dorée
│   │       └── mushaf/
│   │           ├── MushafPageView.tsx    # Page Mushaf 15 lignes, surlignage actif #0F4D44 / #00798E
│   │           ├── MushafOrnaments.tsx   # Bandeaux de sourates dorés avec titre centré optiquement
│   │           └── MushafReader.tsx      # Lecteur pager 604 pages et barre de navigation rapide
```

---

## 7. Guide Technique de Configuration par Composant

### 1. `GoldBorderCard` (`src/components/GoldBorderCard.tsx`)
Composant fondamental d'encadrement doré de Wal-Asr.
* **Propriétés clés :**
  * `borderWidth` : `1.5` par défaut pour les cartes principales, `1.0` pour les boutons secondaires.
  * `borderRadius` : `18` à `24` pour les grandes cartes, `12` pour les badges intermédiaires, `8` à `10` pour les mini-badges.
  * `innerBackgroundColor` : **OBLIGATOIREMENT OPAQUE**.
    - Mode Sombre : `theme.card` (`#1C1E22`), `theme.cardAlt` (`#25282F`), ou `#0F4D44`.
    - Mode Clair : `theme.card` (`#F3EFEA`), ou `#00798E`.
  * `glow` : `true` pour les éléments actifs, cartes de prière courante, ou boutons d'action clés.

### 2. Surlignage de Récitation du St Coran (`MushafPageView.tsx` & `AyahCard.tsx`)
Lors de la lecture audio d'un verset, le conteneur du verset en cours d'écoute doit être instantanément reconnaissable et harmonisé :
* **Mode Sombre** :
  * `backgroundColor` : `#0F4D44` (Vert émeraude nuit signature).
  * `borderColor` : `#E5C478` (Or clair rayonnant, `borderWidth: 1.5`, `borderRadius: 8`).
  * `color` (Calligraphie) : `#F2E7D2` (Crème Wal-Asr pur).
* **Mode Clair** :
  * `backgroundColor` : `#00798E` (Bleu pétrole signature).
  * `borderColor` : `#CFAE68` (Or rayonnant, `borderWidth: 1.5`, `borderRadius: 8`).
  * `color` (Calligraphie) : `#F2E7D2` (Crème Wal-Asr pur).

### 3. Barre de Navigation Supérieure du St Coran (`QuranModal.tsx` & `MushafReader.tsx`)
* **Bouton Retour (`←`) :**
  * `innerBackgroundColor` : `isDark ? '#0F4D44' : '#00798E'`
  * `glow` : `true`
  * Icône : `color="#F2E7D2"`
* **Sélecteur Central de Page (`سورة ... / Page X / 604 ▾`) :**
  * `innerBackgroundColor` : `isDark ? '#0F4D44' : '#00798E'`
  * `glow` : `true`
  * Titre de sourate & Sous-titre : `color="#F2E7D2"`
* **Onglet de Mode Actif (`[ 📖 Mushaf Madinah ]`) :**
  * `backgroundColor` : `isDark ? '#0F4D44' : '#00798E'`
  * Texte & Icône : `color="#F2E7D2"`
* **Bouton Khatmah (`⚑`) :**
  * `innerBackgroundColor` : `isDark ? '#0F4D44' : '#00798E'`
  * Icône : `color="#F2E7D2"`

### 4. Bandeaux d'Ornements de Sourates (`MushafOrnaments.tsx`)
* **Centrage absolu sur Android :**
  * Toujours définir `left: 0, right: 0` avec `textAlign: 'center'` et `alignItems: 'center'`.
  * **Interdiction :** Ne jamais appliquer `writingDirection: 'rtl'` sur le conteneur ou le texte du bandeau de sourate centré, car le moteur de rendu Android décale alors le texte vers la droite de manière asymétrique.
  * Insets latéraux symétriques : `paddingHorizontal: Math.max(height * 0.8, 36)`.
* **Couleur du Titre :**
  * Mode Sombre : `#F2E7D2` (Crème).
  * Mode Clair : `#1A1814` (Anthracite chaud minéral).

### 5. Cartes Inactives et Onboarding (`OnboardingFlow.tsx`)
* **Cartes de prière inactives :** `innerBackgroundColor={theme.cardAlt}` (`#25282F` en mode sombre), garantissant qu'aucun fond bleu ou gris désaccordé ne subsiste.
* **Bouton d'Action Flottant (CTA) :**
  * Encadrement complet avec `GoldBorderCard` (`borderRadius: 18`, `borderWidth: 1.5`, `glow: true`).
  * Fond du bouton : `theme.gold` (`#CFAE68`).
  * Texte & Icône : `#081C15` (Noir émeraude profond d'impact).

---

## 8. Les 10 Règles d'Or Inviolables de Wal-Asr

1. 🚫 **Bannir la bordure unie plate "#CFAE68" sur les grandes cartes** : toujours utiliser le dégradé métallique directionnel via `GoldBorderCard`.
2. 🚫 **Interdiction des fonds transparents dans `innerBackgroundColor`** : ne jamais passer une couleur `rgba(...)` ou `'transparent'` dans `innerBackgroundColor` sous peine de voir le dégradé doré traverser l'élément.
3. 🎨 **Cohérence binaire stricte** :
   - Tout élément interactif ou surligné en mode sombre utilise l'**Émeraude Nuit** ("#0F4D44") et le **Crème** ("#F2E7D2").
   - Tout élément interactif ou surligné en mode clair utilise le **Bleu Pétrole** ("#00798E") et le **Crème** ("#F2E7D2").
4. ✨ **Préserver les ombres de bronze profond** ("#835E24") : indispensables aux extrémités du dégradé doré pour reproduire fidèlement l'effet métallique 3D du logo Wal-Asr.
5. 📱 **Pas de voile d'opacité sur les icônes de navigation** : les 5 icônes 3D de la `TabBar` flottante doivent toujours rayonner avec une clarté totale ("opacity: 1").
6. 🔤 **Chiffres tabulaires sur Android** : toujours ajouter `fontVariant: ['tabular-nums']` et `paddingRight: 6` sur les heures et métriques pour éviter toute troncature.
7. 🏛️ **Pas de `writingDirection: 'rtl'` sur les textes centrés** : pour les titres de sourates ou textes arabes centrés, laisser `textAlign: 'center'` sans forcer `rtl`.
8. 🧩 **Consommation exclusive des jetons** : ne jamais coder de couleur hexadécimale en dur sans vérifier sa correspondance avec `theme` ou les 4 piliers.
9. 🛡️ **Isolation du texte du St Coran** : dans le Mushaf 15 lignes, ne pas envelopper chaque mot dans un composant `<Text>` individuel afin d'éviter tout dépassement de marge ou ellipsis `...` sur Android.
10. 🌟 **Unicité du halo lumineux (`glow`)** : réserver le `glow={true}` aux éléments actifs majeurs pour préserver la hiérarchie visuelle et l'élégance de l'interface.

---

## 9. Miniatures Officielles des Widgets Android (`android:previewImage`)

Ce chapitre consigne les spécifications graphiques, les gabarits vectoriels, la chaîne d'outils de compilation et l'intégration système des miniatures de prévisualisation pour l'ensemble des **8 widgets Android** de Wal-Asr.

### 9.1. Contexte Technique & Problématique des Tiroirs de Widgets

Dans le cycle de vie d'un widget Android, le système d'exploitation et les surcouches constructeurs (notamment **Xiaomi HyperOS / MIUI**, **Samsung One UI**, **Google Pixel Launcher**) exploitent les métadonnées déclarées dans `res/xml/prayer_widget_*_info.xml`.

* **Limitation de `android:previewLayout`** : Le layout XML référencé par `previewLayout` est évalué à froid sans contexte de données réelles par le lanceur d'applications. Sur de nombreux appareils (en particulier Xiaomi / Redmi / POCO sous HyperOS), cela se traduit par des cartes vides, des textes par défaut superposés ou des cadres noirs non dessinés.
* **Solution universelle `android:previewImage`** : L'attribut `android:previewImage` spécifie un bitmap pré-rendu affiché immédiatement dans le catalogue de widgets du lanceur.
* **Contrainte du format vectoriel Android (`<vector>`)** : Le format `VectorDrawable` XML natif d'Android **ne supporte pas** la balise `<text>` (AAPT2 rejetterait la compilation avec une erreur fatale). Par conséquent, les miniatures doivent être générées via un pipeline hybride : **Master vectoriel SVG enrichi** (avec polices TTF embarquées en Base64) ➔ **Compilation PNG sans perte haute densité (`drawable-nodpi`)** par le moteur Sharp / librsvg.

```
┌────────────────────────────────────────────────────────┐
│               1. GABARIT VECTORIEL SVG                 │
│  - Dégradé or 7-stops à 315° (GoldBorderCard natif)    │
│  - Typographie Outfit (400, 500, 700, 900) base64      │
│  - Calligraphie arabe KFGQPC Hafs officielle base64    │
│  - Fond #1C1E22, pastilles #0F4D44, accents #46A081   │
└───────────────────────────┬────────────────────────────┘
                            │ Compilation Sharp (librsvg)
                            ▼
┌────────────────────────────────────────────────────────┐
│            2. RENDU BITMAP HAUTE DENSITÉ               │
│  - PNG 24-bit avec canal alpha et ombres portées       │
│  - Résolution calibrée 1:1 pour les cellules cibles    │
└───────────────────────────┬────────────────────────────┘
                            │ Déploiement automatique
                            ▼
┌────────────────────────────────────────────────────────┐
│             3. INTÉGRATION SYSTÈME ANDROID             │
│  - android/app/src/main/res/drawable-nodpi/            │
│  - Raccordement via android:previewImage dans res/xml/ │
└────────────────────────────────────────────────────────┘
```

---

### 9.2. Catalogue des 7 Widgets et Spécifications des Miniatures

| # | Widget | Grille & Ratio | Dimensions px | Description visuelle | Source SVG | Drawable Déployé |
|:---|:---|:---:|:---:|:---|:---|:---|
| **1** | **Horaires 5 Prières (+ Chourouq)** | **4×2**<br>`2:1` | `800 × 400` | Header ville + date hégirienne, bandeau héro de la prochaine prière, grille 6 colonnes (5 prières + Chourouq) avec mise en valeur de la prière courante. | [`01_widget_preview_medium.svg`](file:///c:/Users/AI_SSE/wal-asr/assets/walasr_branding/SVG/widgets/01_widget_preview_medium.svg) | [`widget_preview_medium.png`](file:///c:/Users/AI_SSE/wal-asr/android/app/src/main/res/drawable-nodpi/widget_preview_medium.png) |
| **2** | **Dashboard Complet** | **4×4**<br>`1:1` | `800 × 800` | En-tête pills dorées, grand affichage météo (28°, ressenti, icône céleste), 8 métriques atmosphériques, barre de progression dynamique de la prière, grille des 5 prières (+ Chourouq). | [`02_widget_preview_full.svg`](file:///c:/Users/AI_SSE/wal-asr/assets/walasr_branding/SVG/widgets/02_widget_preview_full.svg) | [`widget_preview_full.png`](file:///c:/Users/AI_SSE/wal-asr/android/app/src/main/res/drawable-nodpi/widget_preview_full.png) |
| **3** | **Prochaine Prière** | **2×2**<br>`1:1` | `400 × 400` | Widget compact centré : nom de la prière en Émeraude vif (`#46A081`), grande heure (`13:43` Crème), pastille compte à rebours, date hégirienne ambrée. | [`03_widget_preview_small.svg`](file:///c:/Users/AI_SSE/wal-asr/assets/walasr_branding/SVG/widgets/03_widget_preview_small.svg) | [`widget_preview_small.png`](file:///c:/Users/AI_SSE/wal-asr/android/app/src/main/res/drawable-nodpi/widget_preview_small.png) |
| **4** | **Date Hégirienne Carrée** | **2×2**<br>`1:1` | `400 × 400` | Badge Oumm al-Qura KACST, quantième géant (`16` en `#46A081`), mois et année en latin et calligraphie arabe (`١٦ ربيع الثاني ١٤٤٨`), date grégorienne. | [`04_widget_preview_hijri_square.svg`](file:///c:/Users/AI_SSE/wal-asr/assets/walasr_branding/SVG/widgets/04_widget_preview_hijri_square.svg) | [`widget_preview_hijri_square.png`](file:///c:/Users/AI_SSE/wal-asr/android/app/src/main/res/drawable-nodpi/widget_preview_hijri_square.png) |
| **5** | **Bandeau Hégirien** | **4×1**<br>`4:1` | `800 × 200` | Format bandeau horizontal fin : quantième `16` à gauche, colonnes mois/année + date grégorienne, badge officiel KACST à droite. | [`05_widget_preview_hijri.svg`](file:///c:/Users/AI_SSE/wal-asr/assets/walasr_branding/SVG/widgets/05_widget_preview_hijri.svg) | [`widget_preview_hijri.png`](file:///c:/Users/AI_SSE/wal-asr/android/app/src/main/res/drawable-nodpi/widget_preview_hijri.png) |
| **6** | **Verset du Jour** | **4×2**<br>`2:1` | `800 × 400` | Badge capsule dorée « ✨ VERSET DU JOUR », thème spirituel, verset arabe calligraphié KFGQPC Hafs, traduction française centrée sur 2 lignes, référence sourate et 3 boutons d'actions natifs (`[▶]`, `[📖]`, `[🔗]`). | [`06_widget_preview_verse.svg`](file:///c:/Users/AI_SSE/wal-asr/assets/walasr_branding/SVG/widgets/06_widget_preview_verse.svg) | [`widget_preview_verse.png`](file:///c:/Users/AI_SSE/wal-asr/android/app/src/main/res/drawable-nodpi/widget_preview_verse.png) |
| **7** | **Dashboard Céleste** | **4×4**<br>`1:1` | `800 × 800` | Bannière céleste dynamique temps réel (dômes, minarets, soleil/lune selon hauteur calculée, ciel dégradé, météo live), pastille prochaine prière avec compte à rebours interactif, bouton ↻ tactile élargi (15.5sp), grille des prières et du Chourouq (Fajr, Chourouq, Dhouhr, Asr, Maghrib, Icha). | [`07_widget_preview_celestial.svg`](file:///c:/Users/AI_SSE/wal-asr/assets/walasr_branding/SVG/widgets/07_widget_preview_celestial.svg) | [`widget_preview_celestial.png`](file:///c:/Users/AI_SSE/wal-asr/android/app/src/main/res/drawable-nodpi/widget_preview_celestial.png) |

---

### 9.3. Règles Chromatiques & Typographiques Appliquées

1. **Bordure Métallique Dégradée 7-Stops (315°)** :
   Chaque carte miniature applique le dégradé officiel reproduit en SVG :
   ```xml
   <linearGradient id="goldGrad" x1="0%" y1="100%" x2="100%" y2="0%">
     <stop offset="0%" stop-color="#835E24"/>
     <stop offset="17%" stop-color="#B89758"/>
     <stop offset="35%" stop-color="#F8E8AC"/>
     <stop offset="52%" stop-color="#C8A86B"/>
     <stop offset="70%" stop-color="#ECC880"/>
     <stop offset="87%" stop-color="#98753B"/>
     <stop offset="100%" stop-color="#7A541E"/>
   </linearGradient>
   ```
2. **Couleurs de Fond & Contrastes** :
   - Fond de carte principal : `theme.card` sombre (`#1C1E22`).
   - Fond de cellule inactive : `theme.cardAlt` sombre (`#25282F`).
   - Fond de cellule ou pastille active : Émeraude Nuit (`#0F4D44`) avec contour Émeraude Vif (`#46A081`).
3. **Typographies Embarquées sans Dépendance Système** :
   Les fichiers `.ttf` situés dans `android/app/src/main/res/font/` sont injectés directement dans la section `<style>` des SVG sous forme d'URI Base64 :
   - `Outfit-Regular` (400) : Traductions, métriques.
   - `Outfit-Medium` (500) : Labels secondaires, dates grégoriennes.
   - `Outfit-Bold` (700) : Titres, noms de prière, badges.
   - `Outfit-Black` (900) : Température météo, heures majeures, quantièmes hégiriens.
   - `KFGQPC Uthman Taha Naskh / Hafs` : Calligraphie des versets du St Coran et noms arabes sacrés des prières (الفجر, الظهر, etc.).

---

### 9.4. Intégration XML AppWidget Provider

Pour chaque widget, l'attribut `android:previewImage` est couplé à `android:previewLayout` dans `android/app/src/main/res/xml/` :

```xml
<!-- Exemple : android/app/src/main/res/xml/prayer_widget_verse_info.xml -->
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:description="@string/widget_desc_verse"
    android:initialLayout="@layout/prayer_widget_verse"
    android:minWidth="280dp"
    android:minHeight="130dp"
    android:targetCellWidth="4"
    android:targetCellHeight="2"
    android:previewImage="@drawable/widget_preview_verse"
    android:previewLayout="@layout/prayer_widget_verse"
    android:resizeMode="horizontal|vertical"
    android:updatePeriodMillis="1800000"
    android:widgetCategory="home_screen" />
```

*Note sur `drawable-nodpi` :* Les fichiers PNG sont volontairement déployés dans le dossier `android/app/src/main/res/drawable-nodpi/`. Ce qualificateur Android garantit que le système d'exploitation ne redimensionne ni ne ré-échantillonne artificiellement les pixels selon la densité d'écran (dpi), préservant une netteté absolue sur tous les appareils de mdpi à xxxhdpi.

---

### 9.5. Script d'Automatisation & Maintenance

Un script Node.js dédié automatise la régénération intégrale des 7 miniatures vectorielles et leur déploiement :

* **Script source :** [`scripts/generate-widget-previews.mjs`](file:///c:/Users/AI_SSE/wal-asr/scripts/generate-widget-previews.mjs)
* **Commande d'exécution :**
  ```bash
  npm run widgets:previews
  ```
* **Validation de la compilation Android :**
  ```bash
  cd android && .\gradlew :app:processDebugResources
  ```
Le script valide la présence des polices, injecte les calques vectoriels, génère les masters SVG dans `assets/walasr_branding/SVG/widgets/`, sauvegarde les archives PNG dans `assets/walasr_branding/PNG/widgets/`, et met à jour instantanément les drawables de production dans `android/app/src/main/res/drawable-nodpi/`.
