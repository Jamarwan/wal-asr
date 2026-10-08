---
name: walasr-theme-manager
description: >-
  Guide opérationnel et boîte à outils développeur pour l'ajout, la modification
  et la suppression de thèmes Dark et Light dans Wal-Asr (App React Native, 8 Widgets Android,
  Notification permanente). Intègre la checklist inviolable anti-oubli (barre de progression,
  cellule active, badges, tuiles, notification, etc.) et le Theme Studio CLI (node scripts/theme-studio.mjs).
---

# Wal-Asr Theme Manager · Guide Développeur & Gestionnaire de Thèmes

Ce skill régit **l'ajout**, la **modification**, le **remplacement** et la **suppression** des thèmes Dark et Light dans l'ensemble de l'écosystème **Wal-Asr (العَصْر)** :
1. **L'application mobile React Native** (Écrans, cartes `GoldBorderCard`, Mushaf 15 lignes, barres de statut et menus).
2. **Les 8 Widgets Android natifs** (`Dashboard`, `Celestial`, `Full`, `Medium`, `Small`, `Verse`, `Hijri`, `Hijri Square`).
3. **La Notification Permanente Android** (`PrayerNotificationManager`).

---

## 🛠️ Outil Développeur : Theme Studio CLI

Un script CLI Node.js automatisé est disponible dans le projet pour auditer et générer instantanément les fichiers nécessaires :

```bash
# 1. Auditer tous les fichiers (TypeScript, Kotlin, Layouts, Drawables)
node scripts/theme-studio.mjs --audit

# 2. Lister les thèmes actuellement enregistrés
node scripts/theme-studio.mjs --list

# 3. Générer automatiquement les 5 XML drawables pour un nouveau thème ou coloris
node scripts/theme-studio.mjs --generate <id_theme> <couleur_hex> [nom]
# Exemple :
node scripts/theme-studio.mjs --generate cafe #6F4E37 "Or 24K Café"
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
| **5** | **Tuiles Soleil & Lune + Phase lunaire** | `res/drawable/widget_tile_<theme>_light.xml`<br>`PrayerWidgetDashboardProvider.kt` | Tuile avec bordure Or 24K.<br>`moonPhaseColor` configurée avec l'accent du thème (ex: `#6F4E37` pour Café, `#7F1734` pour Bordeaux). |
| **6** | **Notification permanente Android** | `PrayerNotificationManager.kt` | Extraire `goldTheme` du JSON.<br>Adapter `heroBgRes`, `heroLabelColor`, `heroCountdownColor`, `activeBg` et `accentColor`. |
| **7** | **Application React Native** | `src/lib/settingsService.ts`<br>`src/theme/colors.ts`<br>`src/components/SettingsModal.tsx`<br>`App.tsx` | Clé `GoldThemeKey`, tokens `accentColor` / `accentLight`, carte de choix avec traductions (FR/EN/AR), bouton cycle clair en en-tête. |
| **8** | **Mushaf & Cartes Coran** | `src/components/quran/mushaf/MushafPageView.tsx`<br>`src/components/GoldBorderCard.tsx` | Le verset en cours de récitation s'illumine avec l'accent du thème sélectionné, calligraphie en crème `#F2E7D2`. |

---

## 🎨 Les 3 Thèmes Clairs Officiels Actuels

1. **Or 24K Céleste** (`gold_24k`)
   - Accent : Bleu Pétrole `#00798E`
   - Évocation : Clarté, pureté, ciel de jour
2. **Or 24K Bordeaux** (`bordeaux`)
   - Accent : Bordeaux Impérial `#7F1734`
   - Évocation : Majesté, profondeur, parure royale
3. **Or 24K Café** (`cafe`)
   - Accent : Café Précieux `#6F4E37`
   - Évocation : Terre cuite noble, chaleur minérale, café arabica sacré

---

## 🚀 Procédure d'Ajout d'un Nouveau Thème

### Étape 1 : Générer les 5 drawables XML
Exécutez le script CLI pour générer automatiquement les fichiers :
```bash
node scripts/theme-studio.mjs --generate <id> <hexColor>
```
Les 5 fichiers créés dans `android/app/src/main/res/drawable/` :
- `widget_badge_<id>_light.xml`
- `widget_pill_<id>_light.xml`
- `widget_row_highlight_<id>_light.xml`
- `widget_progress_bar_<id>_light.xml`
- `widget_tile_<id>_light.xml`

### Étape 2 : Mettre à jour TypeScript (React Native)
1. **`src/lib/settingsService.ts`** :
   ```typescript
   export type GoldThemeKey = 'gold_24k' | 'celeste' | 'bordeaux' | 'cafe' | '<nouvel_id>';
   ```
2. **`src/theme/colors.ts`** :
   Ajouter la détection et les tokens chromatiques :
   ```typescript
   const isMonTheme = goldTheme === '<nouvel_id>';
   // Définir accentColor, accentLight, accentMuted, accentTint
   ```
3. **`App.tsx`** :
   - Ajouter le thème dans `cycleLightTheme` (cycle exclusif des modes clairs).
   - Mettre à jour la couleur du bouton en-tête.
4. **`src/components/SettingsModal.tsx`** :
   - Mettre à jour `cycleLightTheme`.
   - Ajouter la carte de sélection avec le nom, sous-titre en FR, EN, AR et la pastille de couleur.

### Étape 3 : Mettre à jour les Layouts XML Android
Dans `prayer_widget_dashboard.xml`, `prayer_widget_celestial.xml` et `prayer_widget_full.xml` :
Ajouter la nouvelle `ProgressBar` masquée (`android:visibility="gone"`) avec `@drawable/widget_progress_bar_<id>_light`.

### Étape 4 : Mettre à jour les Fournisseurs Kotlin
1. **`PrayerWidgetDashboardProvider.kt`** & **`PrayerWidgetCelestialProvider.kt`** :
   - Injecter le pourcentage dans la nouvelle barre de progression.
   - Gérer la visibilité dans `applyCardTheme`.
   - Transmettre le flag dans `highlightActivePrayerCell` pour `activeBg`.
   - Définir `moonPhaseColor` et `tileRes`.
2. **`PrayerWidgetFullProvider.kt`** :
   - Mettre à jour la jauge et `emeraldColor`.
3. **`PrayerWidgetSmallProvider.kt`**, **`PrayerWidgetProvider.kt`**, **`PrayerWidgetVerseProvider.kt`**, **`PrayerWidgetHijriProvider.kt`**, **`PrayerWidgetHijriSquareProvider.kt`** :
   - Connecter les badges et couleurs d'accent.
4. **`PrayerNotificationManager.kt`** :
   - Mettre à jour `heroBgRes`, `heroLabelColor`, `heroCountdownColor`, `activeBg`, et `accentColor`.

### Étape 5 : Valider l'audit
```bash
node scripts/theme-studio.mjs --audit
npx tsc --noEmit
```
Le résultat doit afficher **100% de succès**.

---

## 🔄 Procédure de Remplacement ou Modification de Couleur

1. **Remplacement de coloris** :
   - Mettre à jour la valeur HEX dans `src/theme/colors.ts`.
   - Mettre à jour les 5 drawables XML via `node scripts/theme-studio.mjs --generate <id> <newHex>`.
   - Vérifier les valeurs `Color.parseColor("<newHex>")` dans les fichiers Kotlin concernés.
2. **Suppression d'un thème** :
   - Vérifier qu'aucun réglage par défaut ne référence l'ancien thème (fallback sur `gold_24k`).
   - Supprimer la clé dans `GoldThemeKey`.
   - Purger les drawables XML devenus obsolètes.
   - Exécuter `node scripts/theme-studio.mjs --audit` pour certifier l'absence d'orphelins.

---

## ⚡ Mécanisme de Déverrouillage & Synchronisation Réseau/Widgets

Dans `PrayerWidgetSyncManager.kt` :
- L'actualisation lors du déverrouillage de l'appareil (`ACTION_USER_PRESENT`) est exécutée de façon **asynchrone** via un `SingleThreadExecutor` pour ne jamais bloquer l'UI Thread du système.
- Chaque widget et la notification permanente disposent de leur propre bloc `try-catch` isolé : l'erreur d'un composant ne bloque jamais l'actualisation des autres.
- Dès qu'un thème change dans l'app, `PrayerWidgetModule.setData(json)` réécrit le payload dans `SharedPreferences` et déclenche `PrayerWidgetSyncManager.refreshAllWidgets(context)`.
