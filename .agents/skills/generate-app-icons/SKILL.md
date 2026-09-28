---
name: generate-app-icons
description: >-
  Traite, optimise, redimensionne et génère l'ensemble complet des icônes et assets graphiques
  pour Wal-Asr (Expo, Android mipmaps/drawables, iOS appiconset, Windows ICO/notifications,
  SVG inlinés et mihrabSvg.ts) à partir de sources vectorielles SVG (icône complète + foreground arch),
  soit en mode isolé de prévisualisation (sans impacter le projet actif), soit en mode déploiement direct.
---

# Générateur & Synchroniseur d'Icônes Multi-Plateformes Wal-Asr

Ce skill automatise le traitement d'image et la génération multi-plateforme des icônes, notifications et écrans de démarrage pour l'application **Wal-Asr** à partir de fichiers vectoriels SVG sources.

Il supporte deux modes :
1. **Mode Isolé / Prévisualisation (Par défaut)** : Génère l'intégralité des formats, résolutions et configurations dans un sous-dossier dédié (ex: `assets/Nouvelles icones/`) afin de vérifier et valider le rendu sans toucher aux fichiers en production dans le projet.
2. **Mode Déploiement (`--deploy`)** : Remplace et synchronise directement les assets du projet (`assets/`, `android/app/src/main/res/` et `src/assets/mihrabSvg.ts`).

---

## Quand utiliser ce skill

- L'utilisateur fournit de nouveaux fichiers vectoriels SVG d'icônes (ex: `01_mihrab.svg` et `01_mihrab_foreground.svg`) pour Wal-Asr.
- L'utilisateur demande de générer, traiter ou redimensionner les icônes sans les remplacer dans le projet actif (mode sandbox / isolation).
- L'utilisateur demande de déployer ou synchroniser de nouvelles icônes sur Android (`res/mipmap-*`, `res/drawable-*`), iOS (`AppIcon.appiconset`), Windows (`assets/windows/`, `.ico`), Expo (`assets/`) et React Native SVG (`src/assets/mihrabSvg.ts`).
- L'utilisateur mentionne un problème de rognage de l'icône sur Android 12+ (masque circulaire / squircle) ou un problème de styles CSS non interprétés par `react-native-svg`.

---

## Spécifications des Assets Produits

| Asset / Destination | Dimensions / Ratio | Rôle & Règles de Cadrage |
| :--- | :--- | :--- |
| `01_mihrab.png` | 1024×1024 px | Master icône PNG Expo & racine avec fond `#0F4D44` et coins arrondis `rx="224"` |
| `01_mihrab_foreground.png` | 1024×1024 px | Master arche isolée sur fond 100% transparent |
| `adaptive-icon.png` | 1024×1024 px | Arche centrée à **45%** de la zone utile (316×461 px). Reste 100% à l'intérieur du masque circulaire Android de 66% (diamètre 676 px) sans rognage |
| `mihrab_splash.png` | 1024×1024 px | Fond `#0F4D44`, arche centrée à **48%** (337×492 px) pour l'écran de chargement Expo |
| `notification-icon.png` | 192×192 px & 96px | Icônes de notification monochrome blanche |
| `notification-icon.ico` | 16, 24, 32, 48, 64, 128, 256 px | Icône multi-résolution Windows ICO pour notifications / tray |
| `favicon.ico` | 16, 24, 32, 48, 64, 128, 256 px | Favicon Windows / Web multi-résolution |
| `assets/windows/` | 256px, 48px, .ico | Assets de notifications toast et tray pour Windows |
| `01_mihrab_inlined.svg` | SVG | Styles CSS inlinés dans les balises XML pour Sharp et librsvg |
| `01_mihrab_foreground_inlined.svg` | SVG | Foreground SVG avec styles inlinés |
| `mipmap-{m,h,xh,xxh,xxxh}dpi` | 48, 72, 96, 144, 192 px | Icônes standard (`ic_launcher.png`) et circulaires (`ic_launcher_round.png`) |
| `mipmap-* / ic_launcher_foreground` | 108, 162, 216, 324, 432 px | Arche adaptative Android centrée à 45% (formats `.webp` sans perte + `.png`) |
| `drawable-* / splashscreen_logo.png` | 160, 240, 320, 480, 640 px | Logo de splash Android 12+ centré à 48% |
| `drawable-* / notification_icon.png` | 24, 36, 48, 72, 96 px | Notification push Android native |
| `ios/AppIcon.appiconset` | 18 résolutions (20px à 1024px) | Catalogue d'icônes Xcode complet avec `Contents.json` |
| `mihrabSvg.ts` | Code TypeScript | Export des constantes `MIHRAB_SVG_INLINED` et `MIHRAB_FOREGROUND_SVG_INLINED` pour `SvgXml` |

---

## Commandes d'Exécution

Le script d'automatisation se trouve dans :
`.agents/skills/generate-app-icons/scripts/generate-icons.mjs`

### 1. Mode Isolé (Recommandé avant déploiement)
Traite les sources depuis `assets/Nouvelles icones` et enregistre **tout dans ce dossier sans modifier le projet** :

```bash
node .agents/skills/generate-app-icons/scripts/generate-icons.mjs --source-dir "assets/Nouvelles icones" --target-dir "assets/Nouvelles icones"
```

Pour spécifier un autre dossier source :
```bash
node .agents/skills/generate-app-icons/scripts/generate-icons.mjs --source-dir "chemin/vers/dossier" --target-dir "chemin/vers/dossier/output"
```

### 2. Mode Déploiement Direct
Écrase et synchronise tous les assets de production du projet Wal-Asr (`assets/`, `android/app/src/main/res/` et `src/assets/mihrabSvg.ts`) :

```bash
node .agents/skills/generate-app-icons/scripts/generate-icons.mjs --source-dir "assets/Nouvelles icones" --deploy
```

Ou via le script npm intégré :
```bash
npm run sync:icons
```

Options CLI disponibles :
- `--source-dir <path>` : Chemin vers le dossier contenant `01_mihrab.svg` et `01_mihrab_foreground.svg`.
- `--target-dir <path>` : Dossier de sortie (en mode isolé).
- `--deploy` : Applique les changements directement aux fichiers du projet Wal-Asr.
- `--bg-color <hex>` : Couleur de fond de l'icône et du splash screen (par défaut : `#0F4D44`).

---

## Règles d'Implémentation & Bonnes Pratiques

1. **Découpage dynamique (Auto-trim)** : Le script ne dépend d'aucune coordonnée codée en dur. Il extrait le masque alpha de l'arche via `sharp().trim()` pour calculer dynamiquement la largeur et hauteur utiles de l'arche.
2. **Sécurité du masque circulaire Android** :
   - Zone sûre Android Adaptive Icons = cercle central de diamètre 66%.
   - En réglant la hauteur de l'arche à **45%** de la hauteur du canvas, sa diagonale reste strictement inférieure au diamètre du cercle (marge de respiration de ~58 px).
3. **Inlining SVG pour SvgXml** :
   - `react-native-svg` n'interprète pas les balises `<style>` CSS ni les classes.
   - Les propriétés `mix-blend-mode`, `fill`, `opacity` doivent impérativement être converties en attributs XML directs dans `mihrabSvg.ts`.
4. **Support Windows & Web** :
   - Génération automatique des fichiers multi-frames `.ico` (16 à 256 px) pour Windows et le Web (`favicon.ico`, `notification-icon.ico`).
   - Génération des PNG haute définition pour les notifications toast Windows 10/11 dans `assets/windows/`.
