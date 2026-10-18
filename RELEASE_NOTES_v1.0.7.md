# 🌟 Wal-Asr v1.0.7 · Géométrie Céleste Réaliste, Éclipses & Perfection des Widgets

Mise à jour majeure consacrée à l'exactitude astrophysique de la voûte céleste, au réalisme topocentrique des éclipses solaires et lunaires, à la perspective paysagère panoramique et à la continuité visuelle intégrale des widgets Android.

---

### ☀️ Télémétrie Céleste & Éclipses Réelles
- **Éclipses Topocentriques de Haute Précision** : Modélisation continue de la conjonction Soleil–Lune à l'échelle des disques apparents (`eclipseAwareMoonXY`, `diskOverlapArea`). Suppression de 100% des faux positifs lors des nouvelles lunes ordinaires, tout en restituant fidèlement les éclipses réelles (totales avec couronne et protubérances, annulaires, partielles et lunaires cuivrées).
- **Objectif Panoramique à Échelle Uniforme** : Remplacement des projections rigides par une échelle azimutale continue par latitude calibrée sur les déclinaisons extrêmes de la Lune (±28.7°). Aucun tassement artificiel aux bords du cadre.
- **Perspective Atmosphérique de la Mosquée** : Placement et mise à l'échelle dynamique de la mosquée (`mosqueLayout`) selon la latitude de l'observateur. L'arc solaire au solstice d'hiver passe au-dessus du minaret sans masquage ni collision, y compris aux hautes latitudes (Paris, Oslo, Reykjavik).
- **Zénith Dynamique & Écrêtage Naturel** : La hauteur maximale des astres au zénith s'adapte en temps réel au ratio d'écran du conteneur, évitant tout rognage sur écrans larges ou pliables.

### 📱 Widgets Android & Immersion Visuelle
- **Continuité Zénithale Intégrale** : Extension du champ de vision vectoriel (`viewBox` étendu) et liaison continue des strates nuageuses supérieures sur l'ensemble des 8 widgets Android. Élimination complète de tout interstice ou bande sombre au sommet de la bannière (notamment sur le widget Céleste 4x4).
- **Adaptativité Diurne du Logo & Badges** : Harmonisation automatique des contrastes du logo officiel Wal-Asr et du bouton veilleuse en Bleu Pétrole (`#00798E`) le jour et Crème (`#F2E7D2`) la nuit.
- **Sélecteur de Thème Système / Manuel** : Intégration dans les réglages d'un sélecteur dédié à 3 états (Auto / Système, Sombre, Clair) avec réactivité immédiate sur l'ensemble des écrans et des widgets.

---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `1.0.7` (Code `8`).
- **Synchronisation dynamique intégrale** : Alignement strict dans `app.json`, `package.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé à 0 erreur.
- **Distribution** : Prise en charge native d'Obtainium et des Releases GitHub avec déploiement automatique par intégration continue.

---

### 📦 Informations sur l'exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.7` (Code `8`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% Autonome, sans publicité, sans traçage |
