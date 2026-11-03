---
name: generate-widget-previews
description: >-
  Génère, synchronise et déploie les miniatures et prévisualisations vectorielles SVG
  et matricielles PNG des 8 widgets Android de Wal-Asr en modes Clair (Light) et Sombre (Dark).
  Prend en charge la typographie officielle Outfit et KFGQPC Hafs, le dégradé Or Métallique 7-stops,
  l'agrandissement de l'icône Lottie météo, la suppression de la cloche du bandeau 4x1,
  et le rendu astronomique diurne ou crépusculaire des bannières célestes.
---

# Générateur & Synchroniseur de Miniatures de Widgets Wal-Asr (Dual-Mode)

Ce skill régit la conception vectorielle, le rendu haute définition (via Sharp) et le déploiement des vignettes de prévisualisation des **8 widgets Android natifs** de l'application **Wal-Asr (العَصْر)** pour le sélecteur de widgets Android (*Widget Picker*) et les assets de communication.

Le moteur prend en charge **deux modes visuels distincts** :
* ☀️ **Mode Clair (Light Mode - Défaut)** : Fond ivoire minéral `#FAF7F2`, bordure Or 7-stops, cellules de prière crème `#EDE8DF`, accentuation Bleu Pétrole `#00798E`, et bannière céleste de **Plein Jour azur éclatant** avec soleil d'or et dunes dorées lumineuses.
* 🌙 **Mode Sombre (Dark Mode)** : Fond obsidienne `#1C1E22`, bordure Or 7-stops, cellules de prière anthracite `#25282F`, accentuation Émeraude `#0F4D44`, et bannière céleste **Crépuscule Doré / Coucher de Soleil** (`#0F2044` $\rightarrow$ `#FCE4A0`) avec étoiles scintillantes.

---

## 🛠️ Commandes CLI

Le script Node.js autonome est situé dans `scripts/` et dans le dossier de ce skill :

```bash
# 1. Génération et déploiement du Mode Clair vers Android (Recommandé / Défaut)
npm run widgets:previews
# ou
node scripts/generate-widget-previews.mjs --light

# 2. Génération et déploiement du Mode Sombre vers Android
node scripts/generate-widget-previews.mjs --dark

# 3. Génération des deux modes simultanément (Light + Dark dans assets/walasr_branding/)
node scripts/generate-widget-previews.mjs --all

# 4. Génération des deux modes avec choix du mode déployé dans Android (ex: dark)
node scripts/generate-widget-previews.mjs --all --deploy-mode dark

# 5. Rendu de contrôle sans toucher aux drawables Android (staging uniquement)
node scripts/generate-widget-previews.mjs --all --no-deploy
```

---

## 📋 Catalogue des 8 Widgets Officiels

| # | Identifiant | Format | Résolution PNG | Description & Spécificités |
| :-: | :--- | :---: | :---: | :--- |
| **1** | `medium` | **4x2** | 800 x 400 px | **Grille des 5 Prières (+ Chourouq)** : Badges Ville/Date, héro prochaine prière, 6 colonnes (5 prières + Chourouq) avec mise en avant de la prière active. |
| **2** | `full` | **4x4 / 4x3** | 800 x 800 px | **Dashboard Météo & Prières** : Météo en direct avec icône Lottie agrandie (78dp), 8 pastilles atmosphériques, progression et grille des 5 prières (+ Chourouq). |
| **3** | `small` | **2x2** | 400 x 400 px | **Prochaine Prière Compacte** : Ville, nom de la prière, heure géante, badge de compte à rebours et date hégirienne. |
| **4** | `hijri_square` | **4x2** | 800 x 400 px | **Calendrier Grégorien + Hégirien** : deux cartes côte à côte (SOLAIRE / GRÉGORIEN et LUNAIRE / HÉGIRIEN), grand chiffre du jour, nom du jour et mois/année. |
| **5** | `hijri` | **4x1** | 800 x 200 px | **Bandeau Prochaine Prière** : Icône soleil couchant, nom bilingue, pilule centrale interactive, heure canonique (**Sans icône de cloche**). |
| **6** | `verse` | **4x2** | 800 x 400 px | **Verset du Jour Spirituel** : Badge d'en-tête, calligraphie arabe sacrée KFGQPC Hafs, traduction française, référence et 3 boutons d'action (Audio, Livre, Partage). |
| **7** | `celestial` | **4x4** | 800 x 800 px | **Dashboard Céleste & Prières** : Bannière dynamique animée (soleil/dunes/minaret), météo intégrée, bandeau héro, barre de progression et grille des 5 prières (+ Chourouq). |
| **8** | `dashboard` | **4x4** | 800 x 1000 px | **Dashboard Intégral** : Bannière céleste, 8 pastilles météo, 5 prières (+ Chourouq) et carte complète des phases du cycle lunaire. |

---

## 🎨 Spécifications Chromatiques Inviolables (Dual-Mode)

### 1. Mode Clair (`--light`)
* **Fond global de la carte** : `#FAF7F2` (Blanc ivoire minéral)
* **Bordure de carte** : Dégradé 7-stops Or Wal-Asr (`#835E24` $\rightarrow$ `#F8E8AC` $\rightarrow$ `#7A541E`)
* **Boutons & Capsules héro** : Bleu Pétrole `#00798E` avec liseré or, texte crème `#F2E7D2`
* **Cellules inactives** : Fond pierre douce `#EDE8DF`, heure en anthracite `#1A1814`, nom en gris ardoise `#64748B`, arabe en `#8E887E`
* **Cellule active** : Fond Bleu Pétrole `#00798E` avec contour émeraude `#46A081`, texte blanc `#FFFFFF`
* **Bannière Céleste (Plein Jour)** :
  * Ciel : dégradé azur diurne `#1565C0` $\rightarrow$ `#2196F3` $\rightarrow$ `#B3E5FC`
  * Astre : disque solaire d'or franc `#FBBF24`
  * Dunes : sable chaud clair `#FBD7B2`, `#EEBE8B`, `#B9864F`
  * Minaret / Dôme : Vert émeraude `#088575` et Or `#F8E8AC`

### 2. Mode Sombre (`--dark`)
* **Fond global de la carte** : `#1C1E22` (Noir obsidienne doux)
* **Bordure de carte** : Dégradé 7-stops Or Wal-Asr
* **Boutons & Capsules héro** : Émeraude Nuit `#0F4D44` avec liseré or, texte crème `#F2E7D2`
* **Cellules inactives** : Fond anthracite `#25282F`, heure en crème `#F2E7D2`, nom en `#8E887E`, arabe en `#64748B`
* **Cellule active** : Fond Émeraude Nuit `#0F4D44` avec contour `#46A081`, heure `#F2E7D2`, nom `#A7F3D0`
* **Bannière Céleste (Crépuscule Doré)** :
  * Ciel : dégradé crépusculaire `#0F2044` $\rightarrow$ `#8B2E0A` $\rightarrow$ `#FF8C00` $\rightarrow$ `#FCE4A0`
  * Astres : étoiles scintillantes discrètes
  * Dunes : ambre profond et ombre douce `#B45309`, `#78350F`, `#451A03`

---

## 📁 Arborescence des Fichiers Produits

```text
wal-asr/
├── android/app/src/main/res/drawable-nodpi/
│   ├── widget_preview_medium.png
│   ├── widget_preview_full.png
│   ├── widget_preview_small.png
│   ├── widget_preview_hijri_square.png
│   ├── widget_preview_hijri.png
│   ├── widget_preview_verse.png
│   ├── widget_preview_celestial.png
│   └── widget_preview_dashboard.png
└── assets/walasr_branding/
    ├── SVG/widgets/
    │   ├── light/   (01 à 08 vectoriels en Mode Clair)
    │   └── dark/    (01 à 08 vectoriels en Mode Sombre)
    └── PNG/widgets/
        ├── light/   (Rendus HD PNG Mode Clair)
        └── dark/    (Rendus HD PNG Mode Sombre)
```

---

## ⚠️ Règles Inviolables de Conception

1. **Aucune icône de cloche dans le widget bandeau 4x1** : L'heure doit être directement affichée à droite en Outfit Black 44px.
2. **Typographie système Android bypassée** : Les polices `Outfit` (Bold, Medium, Regular, Black) et `KFGQPC Hafs` sont embarquées en base64 dans les SVG pour un rendu Sharp 100% fidèle à l'affichage réel sur smartphone.
3. **Contraste de la tuile lunaire** : Ne jamais coder en dur du texte clair ou blanc sur la tuile lunaire claire du Dashboard (`#EDE8DF`) ; appliquer scrupuleusement la matrice de contraste définie dans `walasr-theme-manager`.
