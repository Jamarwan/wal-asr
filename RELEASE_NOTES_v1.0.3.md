# 🌟 Wal-Asr v1.0.3 · Harmonisation Visuelle & Voûte Céleste du Ta’āmud

Mise à jour d'excellence consolidant l'harmonie géométrique et visuelle des cartes de l'application : calibrage des icônes météo héroïques, perfectionnement du dôme céleste du Ta’āmud ash-Shams et renforcement de la précision liturgique.

---

### 🌤️ Harmonisation Visuelle des Icônes Météo & Nocturnes
- **Calibrage héroïque standardisé (`WeatherCard`)** : Harmonisation de l'icône météo principale à la dimension officielle `size={108}`, s'alignant rigoureusement sur `WeatherSummaryCard` et `KaabaObservatoryCard`.
- **Conteneur & Phase Lunaire équilibrés** : Standardisation du conteneur d'affichage à `108 × 74 px` et dimensionnement précis de `MoonPhaseIcon` à `size={76}`, garantissant un équilibre visuel parfait et une transition sans à-coup entre le ciel diurne et la voûte nocturne.
- **Rendu typographique fluide** : Suppression de tout artefact de décalage ou de saut de ligne dans les libellés de conditions météorologiques WMO.

---

### ☀️ Voûte Céleste du Ta’āmud ash-Shams & Repères de la Qibla
- **Arche de dôme céleste harmonique** : Remplacement du tracé asymétrique par une voûte céleste dôme unifiée $\sin(\theta)^{0{,}70}$ dans `TaamudSunQiblaCard`, conférant la même noblesse esthétique et la même pureté mathématique à la vue locale et à la vue zénithale de La Mecque.
- **Élimination des artefacts graphiques** : Suppression de la boîte résiduelle `0°` sur l'arête gauche du plateau d'horizon.
- **Intégration au sol du repère de la Qibla** : Remplacement de l'icône de Kaaba flottante dans le ciel local par un marqueur et une flèche directionnelle ancrés au sol le long de l'azimut de la Qibla ($74^\circ$ à Dakar).
- **Télémétrie d'ombre gnomonique en temps réel** : Affichage explicite du ratio de projection physique de l'ombre d'un étalon vertical sur le diagramme (`Ombre (1.40×)`) et dans la tuile de télémétrie (`1.40 m/m (1.40×) · 254°`).

---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `1.0.3` (Code `4`).
- **Synchronisation dynamique intégrale** : Mise à jour synchronisée dans `app.json`, `package.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé sans aucune erreur.
- **Performance & Fluidité** : Maintien d'un rendu 60 fps stable sur tous les appareils Android.

---

### 📦 Informations sur l'exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.3` (Code `4`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% Autonome, sans publicité, sans traçage |
