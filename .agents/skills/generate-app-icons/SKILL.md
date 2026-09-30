---
name: generate-app-icons
description: >-
  Traite, optimise, redimensionne et génère l'ensemble complet des icônes et assets graphiques
  pour Wal-Asr (Expo, Android mipmaps/drawables, iOS appiconset, Windows ICO/notifications,
  favicons, SVG inlinés et walasrSvg.ts) à partir des SVG sources de
  assets/walasr_branding/SVG.

  Le script détecte automatiquement la racine du projet à partir du fichier
  package.json, ce qui garantit un déploiement fiable vers assets/,
  android/app/src/main/res/ et src/assets/, indépendamment de l'emplacement
  du skill dans .agents/.

  Fonctionne en deux étapes : génération dans assets/walasr_branding
  (prévisualisation, sans impact sur le projet), puis déploiement vers
  les répertoires du projet.
---

# Générateur & Synchroniseur d'Icônes Multi-Plateformes Wal-Asr

Ce skill automatise le traitement d'image et la génération multi-plateforme des icônes, notifications et écrans de démarrage de l'application **Wal-Asr** à partir des fichiers vectoriels SVG du dossier `assets/walasr_branding/SVG`.

Le workflow se fait **en deux étapes** :
1. **Génération (staging)** : tous les fichiers sont produits dans `assets/walasr_branding/` pour être vérifiés visuellement, sans toucher au projet actif.
2. **Déploiement** : les fichiers validés sont copiés depuis `assets/walasr_branding/` vers `assets/`, `android/app/src/main/res/` et `src/assets/`.

---

## Quand utiliser ce skill

- L'utilisateur ajoute ou modifie des SVG dans `assets/walasr_branding/SVG` (icône, foreground, favicon, notifications).
- L'utilisateur demande de générer ou redimensionner les icônes sans les remplacer dans le projet (étape de génération).
- L'utilisateur demande de déployer ou synchroniser les icônes validées vers Android, iOS, Windows, Expo ou `react-native-svg`.
- L'utilisateur mentionne un rognage de l'icône sur Android 12+ (masque circulaire / squircle) ou des styles CSS non interprétés par `react-native-svg`.

---

## Sources attendues (`assets/walasr_branding/SVG`)

| Fichier | Rôle |
| :--- | :--- |
| `01_walasr.svg` | **Obligatoire.** Icône complète (fond `#0F4D44`, coins arrondis `rx="224"`) |
| `01_walasr_foreground.svg` | **Obligatoire.** Arche isolée sur fond transparent |
| `favicon.svg` | Source des favicons. À défaut, `01_walasr.svg` est utilisé |
| `NN_walasr-notification.svg` | **Toutes** les variantes détectées (ex. `01_`, `02_`) sont traitées ; chacune produit sa série complète d'icônes |
| `*_walasr-logo-*.svg` | Logos (cream, emrauld, gold, petrol) : **ignorés** par le script |

### Variante de notification par défaut

Les noms sans suffixe (`notification-icon.png`, `notification_icon.png` Android, etc.), utilisés par la config Expo / Android, proviennent d'**une seule** variante : la plus petite numérotation (`01`) par défaut. Pour choisir l'autre : `--notif-default 02`. Les autres variantes restent disponibles sous leur nom suffixé.

---

## Arborescence produite dans `assets/walasr_branding/`

| Dossier | Contenu |
| :--- | :--- |
| `SVG/` | `01_walasr_inlined.svg`, `01_walasr_foreground_inlined.svg` (styles CSS inlinés) |
| `PNG/` | Masters, adaptive-icon, splash, favicons, notification par défaut |
| `android/` | Arborescence `res/` (mipmap-*, drawable-*, mipmap-anydpi-v26, values/colors.xml) |
| `ios/AppIcon.appiconset/` | 18 icônes + `Contents.json` |
| `windows/` | `icon.ico`, icônes de notification toast/tray (toutes variantes) |
| `notification-icons/` | Icônes de notification de chaque variante (PNG 192/96 + ICO) |
| `src_assets/` | `walasrSvg.ts` (+ shim `mihrabSvg.ts`) |

Les dossiers `AI/` et `planets/` sont des ressources de design : le script n'y touche pas.

## Spécifications des assets

| Asset | Dimensions / Ratio | Rôle & règles de cadrage |
| :--- | :--- | :--- |
| `PNG/01_walasr.png` | 1024×1024 | Master icône (fond `#0F4D44`, coins arrondis) |
| `PNG/01_walasr_foreground.png` | 1024×1024 | Master arche sur fond 100 % transparent |
| `PNG/adaptive-icon.png` | 1024×1024 | Arche centrée à **45 %** de la hauteur, reste dans le masque circulaire Android (66 %) |
| `PNG/walasr_splash.png` | 1024×1024 | Fond `#0F4D44`, arche centrée à **48 %** |
| `PNG/favicon.png`, `favicon.ico` | 192 px ; 16→256 px | Depuis `favicon.svg` |
| `PNG/notification-icon.png` | 192 px | Notification (variante par défaut) |
| `PNG/walasr-notification-icon.png` | 96 px | Notification (variante par défaut) |
| `PNG/notification-icon.ico` | 16→256 px | Notification Windows (variante par défaut) |
| `notification-icons/walasr-notification-NN-{192,96}.png` et `.ico` | 192 / 96 px ; 16→256 px | Série complète, une par variante |
| `windows/icon.ico` | 16→256 px | Icône d'application Windows |
| `windows/notification_icon[_NN].png`, `_48.png`, `notification-icon[-NN].ico` | 256 / 48 px ; ICO | Toast et tray Windows (défaut + variantes) |
| `android/mipmap-*/ic_launcher.png`, `ic_launcher_round.png` | 48, 72, 96, 144, 192 px | Icônes standard et circulaire |
| `android/mipmap-*/ic_launcher_foreground.webp` | 108, 162, 216, 324, 432 px | Arche adaptative à 45 % (webp sans perte uniquement, un `.png` en plus créerait un doublon de ressource) |
| `android/drawable-*/splashscreen_logo.png` | 160, 240, 320, 480, 640 px | Logo de splash Android 12+ à 48 % |
| `android/drawable-*/notification_icon.png` | 24, 36, 48, 72, 96 px | Notification native (variante par défaut) |
| `android/drawable-*/notification_icon_vNN.png` | 24, 36, 48, 72, 96 px | Une par variante (`v01`, `v02`, ... : un nom de ressource Android ne peut pas commencer par un chiffre) |
| `ios/AppIcon.appiconset/` | 20 à 1024 px | Icônes **opaques** (aplaties sur `#0F4D44`, Apple refuse la transparence) |
| `src_assets/walasrSvg.ts` | TypeScript | `WALASR_SVG_INLINED` et `WALASR_FOREGROUND_SVG_INLINED` pour `SvgXml` |

---

## Commandes

Le script se trouve dans `.agents/skills/generate-app-icons/scripts/generate-icons.mjs`.

### 1. Génération (staging, sans impact sur le projet)
```bash
node .agents/skills/generate-app-icons/scripts/generate-icons.mjs
```
Lit `assets/walasr_branding/SVG` et écrit dans `assets/walasr_branding/`.

Choisir la variante de notification par défaut :
```bash
node .agents/skills/generate-app-icons/scripts/generate-icons.mjs --notif-default 02
```

### 2. Déploiement (après validation visuelle)
```bash
node .agents/skills/generate-app-icons/scripts/generate-icons.mjs --deploy
```
Copie **sans régénérer** le contenu de `assets/walasr_branding/` vers le projet :

| Source (staging) | Destination (projet) |
| :--- | :--- |
| `PNG/*` (fichiers à la racine) | `assets/` |
| `ios/AppIcon.appiconset/` | `assets/ios/AppIcon.appiconset/` |
| `windows/` | `assets/windows/` |
| `android/` | `android/app/src/main/res/` |
| `src_assets/` | `src/assets/` |

`values/colors.xml` n'est jamais écrasé : seule la couleur `iconBackground` est ajoutée ou mise à jour dans le fichier du projet.

### 3. Génération + déploiement en une commande
```bash
node .agents/skills/generate-app-icons/scripts/generate-icons.mjs --all
```

### Scripts npm suggérés
```json
"icons:generate": "node .agents/skills/generate-app-icons/scripts/generate-icons.mjs",
"icons:deploy": "node .agents/skills/generate-app-icons/scripts/generate-icons.mjs --deploy",
"sync:icons": "node .agents/skills/generate-app-icons/scripts/generate-icons.mjs --all"
```

### Options CLI
- `--source-dir <path>` : dossier des SVG (défaut : `assets/walasr_branding/SVG`).
- `--target-dir <path>` : dossier de staging (défaut : `assets/walasr_branding`).
- `--deploy` : synchronise le staging vers le projet, sans régénérer.
- `--all` : génération puis déploiement.
- `--notif-default <NN>` : variante de notification utilisée pour les noms sans suffixe (défaut : la première).
- `--bg-color <hex>` : couleur de fond de l'icône, du splash et d'`iconBackground` (défaut : `#0F4D44`).
- `--no-legacy-shim` : ne génère pas `mihrabSvg.ts`.

---

## Règles d'implémentation & bonnes pratiques

1. **Découpage dynamique (auto-trim)** : aucune coordonnée codée en dur. Le script extrait l'arche du foreground via `sharp().trim()` et calcule sa largeur et hauteur utiles.
2. **Sécurité du masque circulaire Android** : la zone sûre est le cercle central de diamètre 66 %. Avec une arche à 45 % de la hauteur, elle reste à l'intérieur du cercle avec une marge de respiration.
3. **Rendu PNG depuis les SVG sources** : les PNG sont rasterisés depuis les SVG d'origine. Les versions `_inlined.svg` (styles CSS inlinés) sont des livrables pour les outils qui ignorent `<style>`.
4. **Inlining pour `SvgXml`** : `react-native-svg` n'interprète ni `<style>` ni les classes. `mix-blend-mode`, `fill` et `opacity` sont convertis en attributs XML directs dans `walasrSvg.ts`.
5. **Notifications multi-variantes** : chaque fichier `NN_walasr-notification.svg` produit PNG, ICO, drawables Android et assets Windows ; la variante par défaut alimente en plus les noms sans suffixe.
6. **iOS** : les icônes sont aplaties sur la couleur de fond (pas de canal alpha) pour être acceptées par l'App Store.
7. **Windows & Web** : fichiers `.ico` multi-frames (16 à 256 px) pour `favicon.ico`, `icon.ico` et les notifications.
8. Détection automatique de la racine du projet :
   le script ne dépend pas d'un nombre fixe de niveaux de dossiers.
   Il recherche automatiquement le premier dossier contenant
   `package.json` en remontant depuis son propre emplacement.

   Cela garantit que :

   - le skill peut être déplacé dans `.agents/`
   - le déploiement cible toujours le projet Wal‑Asr réel
   - les assets sont copiés dans :
     - `assets/`
     - `android/app/src/main/res/`
     - `src/assets/`
   - le script fonctionne quel que soit l'emplacement du skill
     dans l'arborescence des outils.

   Exemple :

   .agents/
   └── skills/
       └── generate-app-icons/
           └── scripts/
               generate-icons.mjs

   Le script détectera automatiquement :

   C:\Users\AI_SSE\wal-asr

   comme racine du projet grâce à la présence de `package.json`.