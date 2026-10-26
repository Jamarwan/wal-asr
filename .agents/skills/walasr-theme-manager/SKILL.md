---
name: walasr-theme-manager
description: >-
  Guide opérationnel et boîte à outils développeur pour l'ajout, la modification
  et la suppression de thèmes Dark et Light dans Wal-Asr (App React Native, 8 Widgets Android,
  Notification permanente). Intègre la checklist inviolable anti-oubli (barre de progression,
  cellule active, badges, tuiles, typographie dynamique, séparateurs, notification, etc.) et le Theme Studio CLI (node scripts/theme-studio.mjs).
---

# Wal-Asr Theme Manager · Guide Développeur & Gestionnaire de Thèmes

Ce skill régit **l'ajout**, la **modification**, le **remplacement** et la **suppression** des thèmes Dark et Light dans l'ensemble de l'écosystème **Wal-Asr (العَصْر)** :
1. **L'application mobile React Native** (Écrans, cartes `GoldBorderCard`, Mushaf 15 lignes, barres de statut et menus).
2. **Les 8 Widgets Android natifs** (`Dashboard`, `Celestial`, `Full`, `Medium`, `Small`, `Verse`, `Hijri`, `Hijri Square`).
3. **La Notification Permanente Android** (`PrayerNotificationManager`).

---

## 🛠️ Outil Développeur : Theme Studio CLI (`scripts/theme-studio.mjs`)

Un script CLI Node.js automatisé est disponible à la racine du projet pour auditer, générer, extraire les snippets et nettoyer automatiquement les thèmes :

```bash
# 1. Auditer tous les fichiers (TypeScript, Kotlin, Layouts, Drawables, Contraste Lune & Séparateurs)
node scripts/theme-studio.mjs --audit

# 2. Lister les thèmes actuellement enregistrés avec leurs palettes dérivées (accent, dates, heures, séparateurs)
node scripts/theme-studio.mjs --list

# 3. Générer automatiquement les 5 XML drawables + afficher les snippets de code pour un nouveau thème
node scripts/theme-studio.mjs --generate <id_theme> <couleur_hex> [nom]
# Exemple :
node scripts/theme-studio.mjs --generate cafe #6F4E37 "Or 24K Café"

# 4. Afficher instantanément les snippets Kotlin, XML et TypeScript pour un thème
node scripts/theme-studio.mjs --snippets <id_theme> <couleur_hex>

# 5. Supprimer automatiquement les 5 XML drawables et auditer les références de code à purger
node scripts/theme-studio.mjs --remove <id_theme>
```

---

## 📋 La Checklist Inviolable Anti-Oubli

Lors de tout ajout, renommage ou changement de coloris d'un thème, **aucun des 8 éléments suivants ne doit être omis** :

| # | Élément d'interface | Emplacement & Fichiers impactés | Ce qu'il faut vérifier |
| :-: | :--- | :--- | :--- |
| **1** | **Barre de progression** | `res/drawable/widget_progress_bar_<theme>_light.xml`<br>`res/layout/prayer_widget_*.xml`<br>Providers: `Dashboard`, `Celestial`, `Full` | Background `#EDE8DF` + remplissage avec l'accent. Présence des `ProgressBar` dans les 3 layouts et bascule de visibilité dans Kotlin. |
| **2** | **Prière active (grille des 6)** | `res/drawable/widget_row_highlight_<theme>_light.xml`<br>`PrayerWidgetDashboardProvider.kt`<br>`PrayerWidgetCelestialProvider.kt`<br>`PrayerNotificationManager.kt` | Fond unie opaque de l'accent. Dans `highlightActivePrayerCell`, passer les flags de thème pour appliquer `activeBg` et conserver le texte blanc/crème. |
| **3** | **Capsules & Badges d'en-tête** | `res/drawable/widget_badge_<theme>_light.xml`<br>`res/drawable/widget_pill_<theme>_light.xml` | `badge` : contour fin accent sur fond crème minéral `#F9F6F0`.<br>`pill` : fond accent avec dégradé doré Or 24K (315°). Texte **toujours** crème `#F2E7D2`. |
| **4** | **Bandeau héro « Prochaine Prière »** | `PrayerWidgetProvider.kt`<br>`PrayerWidgetDashboardProvider.kt`<br>`PrayerWidgetCelestialProvider.kt` | `heroBgRes` assigné au badge du thème.<br>`heroLabelColor`, `heroNameColor`, `heroCountdownColor` alignés sur l'accent. |
| **5** | **Tuiles Soleil & Lune + Typographie & Contraste des Phases Lunaires** | `res/drawable/widget_tile_<theme>_light.xml`<br>`prayer_widget_dashboard.xml`<br>`PrayerWidgetDashboardProvider.kt` | **RÈGLE CRITIQUE DE CONTRASTE** : Ne **JAMAIS** coder en dur `#F2E7D2` (crème) ou `#C5BEB3` (gris pâle) pour les textes sur tuile claire (fond `#F9F6F0` / `#FAF7F2`). Appliquer la **palette adaptative complète** (voir section dédiée). |
| **6** | **Notification permanente Android** | `PrayerNotificationManager.kt` | Extraire `goldTheme` du JSON.<br>Adapter `heroBgRes`, `heroLabelColor`, `heroCountdownColor`, `activeBg` et `accentColor`. |
| **7** | **Application React Native** | `src/lib/settingsService.ts`<br>`src/theme/colors.ts`<br>`src/components/SettingsModal.tsx`<br>`App.tsx` | Clé `GoldThemeKey`, tokens `accentColor` / `accentLight`, carte de choix avec traductions (FR/EN/AR), bouton cycle clair en en-tête. |
| **8** | **Mushaf & Cartes du St Coran** | `src/components/quran/mushaf/MushafPageView.tsx`<br>`src/components/GoldBorderCard.tsx` | Le verset en cours de récitation s'illumine avec l'accent du thème sélectionné, calligraphie en crème `#F2E7D2`. |

---

## 🌓 Règle Inviolable de Contraste Typographique : Tuile Éphéméride Lune

Sur la tuile `widget_dashboard_moon_card`, le fond utilise `@drawable/widget_tile_<theme>_light` (fond crème `#F9F6F0` / `#FAF7F2` en mode clair). Les textes crème ou gris clair sont **totalement invisibles**.

### Matrice des couleurs requises dans `PrayerWidgetDashboardProvider.kt` :

```kotlin
// 1. Détection du thème
val isBordeaux = goldTheme == "bordeaux"
val isCafe = goldTheme == "cafe"
// (Ajouter le nouveau thème ici, ex: val isMonTheme = goldTheme == "mon_theme")

// 2. Couleur d'accentuation du thème
val themeAccentColor = if (isDark) {
    Color.parseColor("#62B89A")
} else if (isCafe) {
    Color.parseColor("#6F4E37")
} else if (isBordeaux) {
    Color.parseColor("#7F1734")
} else {
    Color.parseColor("#0F4D44") // Céleste
}

// 3. Titre "PHASES DU CYCLE" :
val moonTitleColor = if (isDark) Color.parseColor("#F2E7D2") else themeAccentColor
views.setTextColor(R.id.widget_dashboard_moon_title, moonTitleColor)

// 4. Badge [ Prochain ] :
views.setInt(R.id.widget_dashboard_moon_next_badge, "setBackgroundResource", badgeBgRes)
views.setTextColor(R.id.widget_dashboard_moon_next_badge, themeAccentColor)

// 5. Progression du quartier :
val currentProgressColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
views.setTextColor(R.id.widget_dashboard_moon_progress_current, currentProgressColor)
views.setTextColor(R.id.widget_dashboard_moon_progress_target, themeAccentColor)

// 6. Les 4 colonnes de phases (Nom, Date, Heure) :
val inactivePhaseNameColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
val inactivePhaseDateColor = if (isDark) {
    Color.parseColor("#C5BEB3")
} else if (isCafe) {
    Color.parseColor("#5A4537")
} else if (isBordeaux) {
    Color.parseColor("#6A2638")
} else {
    Color.parseColor("#1B4D43")
}

val inactivePhaseTimeColor = if (isDark) {
    Color.parseColor("#C5BEB3")
} else if (isCafe) {
    Color.parseColor("#7D6B5D")
} else if (isBordeaux) {
    Color.parseColor("#7D4E5B")
} else {
    Color.parseColor("#3B6158")
}

for (i in 0..3) {
    if (i == 0) { // Phase immédiatement prochaine
        views.setTextColor(phaseNameIds[i], themeAccentColor)
        views.setTextColor(phaseDateIds[i], themeAccentColor)
        views.setTextColor(phaseTimeIds[i], themeAccentColor)
    } else {      // Phases suivantes
        views.setTextColor(phaseNameIds[i], inactivePhaseNameColor)
        views.setTextColor(phaseDateIds[i], inactivePhaseDateColor)
        views.setTextColor(phaseTimeIds[i], inactivePhaseTimeColor)
    }
}

// 7. Séparateurs verticaux de colonnes (15% d'opacité de l'accent en clair, 12% blanc en sombre) :
val sepColor = if (isDark) {
    Color.parseColor("#1FFFFFFF")
} else if (isCafe) {
    Color.parseColor("#256F4E37")
} else if (isBordeaux) {
    Color.parseColor("#257F1734")
} else {
    Color.parseColor("#250F4D44")
}
views.setInt(R.id.widget_dashboard_moon_sep_1, "setBackgroundColor", sepColor)
views.setInt(R.id.widget_dashboard_moon_sep_2, "setBackgroundColor", sepColor)
views.setInt(R.id.widget_dashboard_moon_sep_3, "setBackgroundColor", sepColor)
```

---

## 🎨 Les 3 Thèmes Clairs Officiels Actuels

1. **Or 24K Céleste** (`gold_24k` ou `celeste`)
   - Accent primaire : Bleu Pétrole `#00798E` / Vert Émeraude `#0F4D44`
   - Dates inactives : `#1B4D43` | Heures inactives : `#3B6158` | Séparateurs : `#250F4D44`
2. **Or 24K Bordeaux** (`bordeaux`)
   - Accent primaire : Bordeaux Impérial `#7F1734`
   - Dates inactives : `#6A2638` | Heures inactives : `#7D4E5B` | Séparateurs : `#257F1734`
3. **Or 24K Café** (`cafe`)
   - Accent primaire : Café Précieux `#6F4E37`
   - Dates inactives : `#5A4537` | Heures inactives : `#7D6B5D` | Séparateurs : `#256F4E37`

---

## 🚀 Procédure d'Ajout d'un Nouveau Thème

### Étape 1 : Générer les 5 drawables XML et obtenir les snippets
Exécuter la CLI :
```bash
node scripts/theme-studio.mjs --generate <id> <hexColor> "[Nom du Thème]"
```
La commande génère immédiatement :
- `res/drawable/widget_badge_<id>_light.xml`
- `res/drawable/widget_pill_<id>_light.xml`
- `res/drawable/widget_row_highlight_<id>_light.xml`
- `res/drawable/widget_progress_bar_<id>_light.xml`
- `res/drawable/widget_tile_<id>_light.xml`
et affiche les snippets de code pour Kotlin, XML et TypeScript.

### Étape 2 : Mettre à jour TypeScript (React Native)
1. **`src/lib/settingsService.ts`** :
   Ajouter `<nouvel_id>` au type `GoldThemeKey`.
2. **`src/theme/colors.ts`** :
   Ajouter `const isMonTheme = goldTheme === '<nouvel_id>';` et les tokens chromatiques.
3. **`App.tsx`** & **`src/components/SettingsModal.tsx`** :
   Ajouter le thème dans `cycleLightTheme` et la carte de sélection.

### Étape 3 : Mettre à jour les Layouts XML Android
Dans `prayer_widget_dashboard.xml`, `prayer_widget_celestial.xml` et `prayer_widget_full.xml` :
Ajouter la nouvelle `ProgressBar` masquée (`android:visibility="gone"`) liée à `@drawable/widget_progress_bar_<id>_light`.

### Étape 4 : Mettre à jour les Fournisseurs Kotlin
Dans `PrayerWidgetDashboardProvider.kt` :
1. Ajouter la variable booléenne `val is<Theme> = goldTheme == "<id>"`.
2. Mettre à jour `themeAccentColor`, `inactivePhaseDateColor`, `inactivePhaseTimeColor`, et `sepColor`.
3. Gérer la visibilité de la barre de progression dans `applyCardTheme`.
4. Répéter l'assignation de couleur dans `PrayerWidgetCelestialProvider.kt`, `PrayerWidgetFullProvider.kt`, et `PrayerNotificationManager.kt`.

### Étape 5 : Valider l'audit et compiler
```bash
node scripts/theme-studio.mjs --audit
powershell -ExecutionPolicy Bypass -File scripts/build-and-deploy-apk.ps1 -SkipClean
```

---

## 🔄 Procédure de Remplacement ou Modification de Couleur

1. **Remplacement de coloris** :
   - Mettre à jour la valeur HEX dans `src/theme/colors.ts`.
   - Régénérer les 5 drawables XML via :
     ```bash
     node scripts/theme-studio.mjs --generate <id> <newHex>
     ```
   - Mettre à jour les valeurs dans `PrayerWidgetDashboardProvider.kt` (`themeAccentColor`, `inactivePhaseDateColor`, `inactivePhaseTimeColor`, `sepColor`) et `PrayerNotificationManager.kt`.
2. **Validation** :
   - Lancer `node scripts/theme-studio.mjs --audit` pour vérifier que tout est conforme.

---

## 🗑️ Procédure de Suppression d'un Thème

1. **Suppression automatique des drawables** :
   ```bash
   node scripts/theme-studio.mjs --remove <id>
   ```
2. **Nettoyage du code** :
   - Retirer la clé de `GoldThemeKey` dans `src/lib/settingsService.ts`.
   - Retirer la détection dans `src/theme/colors.ts`.
   - Retirer la branche conditionnelle dans `PrayerWidgetDashboardProvider.kt` et `PrayerNotificationManager.kt`.
   - Retirer la `ProgressBar` dédiée dans les fichiers de layouts.
3. **Certification finale** :
   ```bash
   node scripts/theme-studio.mjs --audit
   ```
   L'audit doit certifier que l'application est 100% propre et sans références orphelines.
