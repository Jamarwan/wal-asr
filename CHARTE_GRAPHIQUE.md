# ⚜️ Charte Graphique Officielle · Wal-Asr (العَصْر)

> **Version :** 2.0 (Édition Définitive)  
> **Date de référence :** Octobre 2026  
> **Auteur & Direction Artistique :** Jamarwan  
> **Application :** Wal-Asr — Horaires de prière, astronomie céleste & Saint Coran  

---

## 1. Philosophie Visuelle & ADN de Marque

L'identité visuelle de **Wal-Asr** repose sur l'harmonie intemporelle entre **spiritualité sacrée**, **rigueur astronomique** et **élégance contemporaine haut de gamme**.

* **Le Mihrab & la Pierre** : Évoqués par le **Crème Wal-Asr** (`#F2E7D2`), couleur minérale noble, chaleureuse et apaisante.
* **La Précision & la Clarté (Jour)** : Incarnées par le **Bleu Pétrole** (`#00798e`), signature du mode clair, inspiré de l'océan zénithal et de la sérénité diurne.
* **La Nuit & la Dévotion (Nuit)** : Symbolisées par l'**Émeraude Nocturne** (`#0F4D44`), vert islamique profond, majestueux et propice au recueillement.
* **Le Rayonnement Céleste** : Matérialisé par l'**Or Métallique Wal-Asr** (`WALASR_GOLD_PALETTE`), un dégradé luxueux extrait du logo officiel avec reflets zénithaux spéculaires et ombres de bronze.

---

## 2. Logos Officiels & Fichiers Sources

Les logos sont stockés sous forme vectorielle pure dans [`assets/walasr_branding/SVG/logos/`](file:///c:/Users/AI_SSE/wal-asr/assets/walasr_branding/SVG/logos) :

| Fichier SVG | Nom officiel | Teinte dominante | Usage privilégié |
| :--- | :--- | :--- | :--- |
| **`01_walasr-logo-cream.svg`** | Logo Crème | `#F2E7D2` | Textes sur fonds sombres, bannières nocturnes, splash screen |
| **`02_walasr-logo-emrauld.svg`** | Logo Émeraude | `#0F4D44` | Documents institutionnels, fond clair émeraude |
| **`03_walasr-logo-gold.svg`** | Logo Or Métallique | Dégradé 7 stops | **Référence absolue du doré Wal-Asr**, bannières premium, icônes d'app |
| **`04_walasr-logo-petrol.svg`** | Logo Bleu Pétrole | `#00798e` | En-tête jour (bannière diurne), documents officiels jour |

### Typographie Arabe du Titre :
* **Texte :** `العَصْر` (Al-Asr)
* **Graisse :** `Outfit_900Black` / Calligraphie sacrée
* **Couleur Jour :** `#00798e` (Pétrole) | **Couleur Nuit :** `#F2E7D2` (Crème doré)

---

## 3. Le Thème Doré Métallique Officiel

Le doré de Wal-Asr **n'est pas une couleur unie plate**. C'est un dégradé métallique directionnel à 7 points d'arrêt reproduisant la réflexion de la lumière sur l'or poli.

### 📐 Formule Mathématique du Dégradé (`WALASR_GOLD_PALETTE`) :
Source du composant : [`src/components/GoldBorderCard.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/GoldBorderCard.tsx#L15-L31)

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

### 💫 Propriétés Spéculaires & Effet Halo :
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
| **Crème Wal-Asr** | `#F2E7D2` | `(242, 231, 210)` | Pierre du Mihrab, textes sur fonds émeraude/pétrole |
| **Bleu Pétrole** | `#00798e` | `(0, 121, 142)` | Signature Mode Clair (pastilles, badges, icônes) |
| **Émeraude** | `#0F4D44` | `(15, 77, 68)` | Signature Mode Sombre (pastilles, badges, icônes) |
| **Or Métallique** | *Gradient 7 stops* | *Voir section 3* | Lisérés de cartes, reflets, cadres, bannières |

---

### B. Mode Clair (Light Mode) :
Fichier source : [`src/theme/colors.ts` -> `LightColors`](file:///c:/Users/AI_SSE/wal-asr/src/theme/colors.ts#L41-L80)

| Jeton de thème | Valeur HEX | Description / Usage |
| :--- | :--- | :--- |
| `theme.bg` | `#FAF7F2` | **Arrière-plan global de l'app** (blanc ivoire clair minéral) |
| `theme.card` | `#F3EFEA` | **Fond unifié de toutes les cartes** (pierre de sable douce, harmonie totale) |
| `theme.cardAlt` | `#F3EFEA` | Fond pierre doux pour sous-cartes et concordances |
| `theme.cardBorder` | `#E5E0D8` | Ligne de démarcation subtile interne |
| `theme.textPrimary` | `#1A1814` | Texte principal fort (anthracite chaud) |
| `theme.textSecondary`| `#475569` | Texte secondaire et labels |
| `theme.textMuted` | `#6B6660` | Textes tertiaires et métriques discrètes |
| `theme.emerald` | `#00798e` | Accent principal jour (Bleu Pétrole Wal-Asr) |
| `theme.emeraldLight`| `#0097b2` | Surbrillance et accents interactifs |
| `theme.emeraldMuted`| `rgba(0,121,142,0.14)` | Fond de badges légers |
| `theme.gold` | `#CFAE68` | Accent doré ponctuel |
| `theme.badgeBg` | `#00798e` | Fond de capsules et pastilles hautes/basses |
| `theme.borderGold` | `#CFAE68` | Fallback bordure (préférer `GoldBorderCard`) |

---

### C. Mode Sombre (Dark Mode) :
Fichier source : [`src/theme/colors.ts` -> `DarkColors`](file:///c:/Users/AI_SSE/wal-asr/src/theme/colors.ts#L4-L39)

| Jeton de thème | Valeur HEX | Description / Usage |
| :--- | :--- | :--- |
| `theme.bg` | `#121316` | **Arrière-plan global de l'app** (noir obsidienne profond et chaud) |
| `theme.card` | `#1C1E22` | Fond de carte sombre équilibré |
| `theme.cardAlt` | `#25282F` | Fond de tuiles et blocs internes |
| `theme.cardBorder` | `#2E323B` | Bordure interne discrète |
| `theme.textPrimary` | `#F2E7D2` | **Texte principal Crème Wal-Asr** (parfaite lisibilité) |
| `theme.textSecondary`| `#C5BEB3` | Texte secondaire crème atténué |
| `theme.textMuted` | `#8E887E` | Textes d'indications et de détails discrets |
| `theme.emerald` | `#46A081` | Accent émeraude lumineux sur fond noir |
| `theme.emeraldTint` | `#13382C` | Teinte émeraude nocturne profonde |
| `theme.badgeBg` | `#0F4D44` | Fond de capsules et pastilles hautes/basses |

---

## 5. Typographie & Règles Textuelles

### Police Officielle : **Outfit** (Google Fonts)
Intégrée via `@expo-google-fonts/outfit` :

* **`Outfit_900Black`** :
  * Titre Wal-Asr de la bannière principale (`fontSize: 36`)
  * Grands nombres d'impact (ex: Heure de prière zénithale `fontSize: 28`)
* **`Outfit_700Bold`** :
  * Titres de sections, boutons d'action majeurs, badges d'état
* **`Outfit_600SemiBold`** :
  * Sous-titres, étiquettes de métriques, éléments de navigation
* **`Outfit_500Medium`** :
  * Valeurs numériques de données, descriptions courtes
* **`Outfit_400Regular`** :
  * Textes de lecture continue, explications d'algorithmes astronomiques

### Règles d'Or Typographiques :
1. **Chiffres et Heures** : Toujours utiliser `fontVariant: ['tabular-nums']` avec un padding de sécurité horizontal (`paddingRight: 6`) et `letterSpacing: 0` afin d'éviter toute troncature du glyphe droit sur Android.
2. **Texte sur Remplissages Signature (`#00798e` ou `#0F4D44`)** : Toujours appliquer le **Crème Wal-Asr** (`#F2E7D2`), jamais de blanc pur ou de gris.

---

## 6. Composants d'Interface Signature

### 1. `GoldBorderCard` :
Le composant de référence pour tout encadrement de carte majeure dans l'application.
* **Règle absolue :** `innerBackgroundColor` doit impérativement être une couleur **opaque** (`theme.card`, `theme.cardAlt`, etc.).
* *Interdiction :* Ne jamais passer une couleur semi-transparente `rgba(...)` dans `innerBackgroundColor`, car le dégradé doré sous-jacent traverserait la carte. Si une teinte est nécessaire, elle doit être appliquée dans `contentStyle.backgroundColor`.

### 2. Pastille Flottante Haute (Barre d'Onglets 3D) :
* **Forme :** Capsule arrondie (`borderRadius: 34`, hauteur `68dp`).
* **Fond :** `#00798e` (Jour) | `#0F4D44` (Nuit).
* **Contour :** `GoldBorderCard` (`borderWidth: 1.5`).
* **Icônes 3D :** Taille `44x44`, affichées à **100% d'opacité (`opacity: 1`)**, vives et éclatantes. L'onglet actif se distingue par un léger agrandissement (`scale: 1.10`) et une ligne indicatrice crème dorée (`#f2e7d2`).

### 3. Pastille Flottante Basse (Raccourcis Qibla / Langue / Thème / Réglages) :
* **Forme :** Capsule effilée à bords semi-circulaires (`HeaderShortcutPill`).
* **Icônes :** Vecteurs Ionicons fins couleur Crème `#F2E7D2`.
* **Séparateurs verticaux :** Filet doré discret `rgba(207, 174, 104, 0.35)`.

---

## 7. Les Règles d'Or Inviolables de Wal-Asr

1. 🚫 **Bannir la bordure unie jaune `#CFAE68`** sur les grandes cartes : toujours utiliser le dégradé métallique `GoldBorderCard`.
2. 🚫 **Ne jamais rendre le fond des cartes transparent**, afin de préserver leur contraste sur le fond d'écran `#FAF7F2` (ou `#F2E7D2` lors des tests).
3. ✨ **Toujours préserver les reflets de bronze profond (`#835E24`)** aux extrémités du dégradé doré pour garantir l'effet métallique réaliste du logo.
4. 📱 **Pas de voile d'opacité sur les icônes de navigation** : les 5 icônes 3D doivent toujours rayonner avec une clarté totale (`opacity: 1`).
