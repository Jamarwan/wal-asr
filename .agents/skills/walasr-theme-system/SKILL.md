---
name: walasr-theme-system
description: >-
  Guide opérationnel et règles strictes d'application du design system et de la charte graphique
  officielle de Wal-Asr (Émeraude Nuit #0F4D44, Bleu Pétrole #00798E, Crème #F2E7D2, Or Métallique 7-stops,
  GoldBorderCard, Mushaf 15 lignes, gestion des thèmes Sombre et Clair).
---

# Design System & Charte Graphique Officielle · Wal-Asr

Ce skill régit l'application stricte et cohérente de la charte graphique et du design system de l'application **Wal-Asr (العَصْر)**.

Toute modification visuelle, ajout de composant, création d'écran ou ajustement de couleur **doit impérativement respecter les règles et jetons définis dans ce skill** et dans [`CHARTE_GRAPHIQUE.md`](file:///c:/Users/AI_SSE/wal-asr/CHARTE_GRAPHIQUE.md).

---

## Quand utiliser ce skill

- L'utilisateur demande de modifier ou styliser un écran, une carte, un bouton ou un composant de Wal-Asr.
- L'utilisateur mentionne les couleurs (Crème, Doré, Vert Émeraude, Bleu Pétrole, Dark Mode, Light Mode).
- L'utilisateur travaille sur le St Coran (Mushaf 15 lignes, vue verset par verset, surlignage de récitation audio, bandeaux de sourates).
- L'utilisateur demande d'harmoniser ou d'aligner des éléments sur le thème de l'application.
- Création ou modification de cartes utilisant `GoldBorderCard`.

---

## 1. Les 4 Piliers Chromatiques Inviolables

| Nom | HEX / Valeur | Usage officiel |
| :--- | :--- | :--- |
| **Crème Wal-Asr** | `#F2E7D2` | **Calligraphie arabe**, textes sur fond bleu/émeraude, icônes d'action, chiffres sacrés. |
| **Émeraude Nuit** | `#0F4D44` | **Signature Mode Sombre** : Fond du verset récité, boutons d'action, capsules, badge de page. |
| **Bleu Pétrole** | `#00798E` | **Signature Mode Clair** : Fond du verset récité, boutons d'action, capsules, badge de page. |
| **Or Métallique** | `WALASR_GOLD_PALETTE` | Dégradé 7 stops extrait du logo officiel pour toutes les bordures de cartes majeures. |

---

## 2. Table de Concordance Sombre / Clair (Dual-Mode Matrix)

| Élément d'interface | 🌙 Mode Sombre (Dark) | ☀️ Mode Clair (Light) |
| :--- | :--- | :--- |
| **Arrière-plan global (`theme.bg`)** | `#121316` (Noir obsidienne) | `#FAF7F2` (Blanc ivoire minéral) |
| **Fond de carte (`theme.card`)** | `#1C1E22` | `#F3EFEA` (Pierre de sable douce) |
| **Fond carte inactive (`theme.cardAlt`)** | `#25282F` | `#F3EFEA` |
| **Texte principal (`theme.textPrimary`)** | `#F2E7D2` (Crème) | `#1A1814` (Anthracite chaud) |
| **Verset récité (Fond)** | `#0F4D44` (Émeraude nuit) | `#00798E` (Bleu pétrole) |
| **Verset récité (Calligraphie)** | `#F2E7D2` (Crème) | `#F2E7D2` (Crème) |
| **Verset récité (Liseré)** | `#E5C478` (Or clair, `1.5px`) | `#CFAE68` (Or rayonnant, `1.5px`) |
| **Bouton Retour `←` (Fond)** | `#0F4D44` | `#00798E` |
| **Bouton Retour `←` (Flèche)** | `#F2E7D2` | `#F2E7D2` |
| **Badge saut de page du St Coran (Fond)** | `#0F4D44` | `#00798E` |
| **Badge saut de page du St Coran (Texte)** | `#F2E7D2` | `#F2E7D2` |
| **Onglet actif & Bouton Khatmah** | `#0F4D44` + `#F2E7D2` | `#00798E` + `#F2E7D2` |

---

## 3. Dégradé Or Métallique (`WALASR_GOLD_PALETTE`)

Ne **jamais** utiliser une couleur or plate unie (`#CFAE68`) comme bordure de grande carte.  
Toujours utiliser le dégradé 7 points d'arrêt défini dans [`src/components/GoldBorderCard.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/GoldBorderCard.tsx) :

```typescript
import { GoldBorderCard, WALASR_GOLD_PALETTE } from '../components/GoldBorderCard';

// Les 7 stops du gradient officiel :
// '#835e24' (0.00) -> '#b18336' (0.16) -> '#cfae68' (0.34) -> '#f8e8ac' (0.51)
// -> '#d4b672' (0.69) -> '#bb8b39' (0.84) -> '#835e24' (1.00)
```

---

## 4. Règles d'Implémentation Cruciales

### ⚠️ Règle 1 : `innerBackgroundColor` OPAQUE OBLIGATOIRE
Dans `GoldBorderCard`, la propriété `innerBackgroundColor` **doit impérativement être une couleur 100% opaque** :
- ✅ `innerBackgroundColor={theme.card}`
- ✅ `innerBackgroundColor={theme.cardAlt}`
- ✅ `innerBackgroundColor={isDark ? '#0F4D44' : '#00798E'}`
- ❌ **INTERDIT :** `rgba(...)` ou `'transparent'` dans `innerBackgroundColor`. Cela ferait traverser le dégradé doré sous la carte !

### ⚠️ Règle 2 : Surlignage de Verset dans le Mushaf 15 Lignes
Dans [`src/components/quran/mushaf/MushafPageView.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/quran/mushaf/MushafPageView.tsx) :
```tsx
const effectiveTextColor = hasActiveAyah
  ? '#F2E7D2'
  : textColor;

<View
  style={[
    styles.lineBox,
    {
      height: lineHeight,
      backgroundColor: hasActiveAyah
        ? (isDark ? '#0F4D44' : '#00798E')
        : 'transparent',
      borderColor: hasActiveAyah
        ? (isDark ? '#E5C478' : '#CFAE68')
        : 'transparent',
      borderWidth: 1.5,
      borderRadius: 8,
    },
  ]}
>
  <Text style={[styles.lineText, { color: effectiveTextColor, ... }]}>
    {nodes}
  </Text>
</View>
```
*Note technique :* Toujours garder `nodes.push(piece.text)` en chaîne brute (ne pas envelopper chaque mot dans un `<Text>` distinct) afin de préserver la justification parfaite sans troncature `...` sur Android.

### ⚠️ Règle 3 : Centrage des Bandeaux de Sourate sur Android
Dans [`src/components/quran/mushaf/MushafOrnaments.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/quran/mushaf/MushafOrnaments.tsx) :
- Toujours utiliser `left: 0, right: 0`, `textAlign: 'center'`, `alignItems: 'center'`.
- ❌ **Ne jamais ajouter `writingDirection: 'rtl'`** sur le conteneur du titre centré, car Android subit un bug de décalage asymétrique vers la droite.

### ⚠️ Règle 4 : Chiffres et Heures sur Android
Toujours appliquer sur les textes d'heures ou de compteurs :
```tsx
fontVariant: ['tabular-nums'],
paddingRight: 6,
letterSpacing: 0,
```
Cela garantit que le dernier chiffre à droite n'est jamais tronqué par le moteur de rendu Android.

### ⚠️ Règle 5 : Miniatures Officielles des Widgets Android (`npm run widgets:previews`)
Sur Android (notamment HyperOS / MIUI, Samsung One UI), les widgets doivent impérativement déclarer `android:previewImage="@drawable/widget_preview_*"` en plus de `previewLayout` dans `res/xml/` pour afficher un aperçu fiable dans le tiroir d'applications.
- **Rendu vectoriel vers PNG** : Le script [`scripts/generate-widget-previews.mjs`](file:///c:/Users/AI_SSE/wal-asr/scripts/generate-widget-previews.mjs) produit les 6 masters SVG et compile les PNG haute densité dans `android/app/src/main/res/drawable-nodpi/`.
- **Règle typographique des miniatures** : Toujours envelopper les textes longs sur plusieurs lignes (ex. la traduction française du widget Verset du Jour via `<tspan>`) pour éviter tout rognage sur les côtés.
- **Commande de régénération** : `npm run widgets:previews`.

---

## 5. Checklist Avant Commit UI

Avant de finaliser une modification de code sur l'interface :
1. [ ] Le composant consomme-t-il `useTheme()` depuis `src/theme/ThemeContext` ?
2. [ ] Le comportement en mode sombre ET en mode clair a-t-il été vérifié ?
3. [ ] Les boutons/éléments actifs utilisent-ils `#0F4D44` en sombre et `#00798E` en clair ?
4. [ ] La calligraphie ou le texte sur fond actif est-il bien `#F2E7D2` (Crème) ?
5. [ ] Aucune couleur `rgba(...)` transparente n'est-elle passée dans `innerBackgroundColor` de `GoldBorderCard` ?
6. [ ] La compilation TypeScript (`npx tsc --noEmit`) est-elle validée ?
7. [ ] Si des widgets sont modifiés : les miniatures `npm run widgets:previews` et `./gradlew :app:processDebugResources` sont-elles synchronisées ?
