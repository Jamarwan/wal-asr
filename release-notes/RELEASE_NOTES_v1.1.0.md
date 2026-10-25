# 🌟 Wal-Asr v1.1.0 · Voûte Céleste Astrophysique, Extinction Stellaire & Harmattan Réel

Mise à niveau majeure de la fidélité optique et astrophysique de Wal-Asr : modélisation rigoureuse de l'extinction stellaire de Beer-Lambert, asservissement du rougissement lunaire à la masse d'air optique, brume nocturne saharienne d'Harmattan et cohérence scientifique des indices d'observation.

---

### 🌌 Télémétrie Céleste & Expérience Visuelle
- **Extinction stellaire physique (Beer-Lambert & Pogson)** :
  - Remplacement des coupures empiriques par la loi d'extinction exponentielle selon l'épaisseur optique réelle des aérosols ($\Delta m = 1.0857 \cdot \tau \cdot X$).
  - Préservation du flux des étoiles brillantes (Véga, Sirius, Arcturus...) qui conservent toute leur majesté céleste.
  - Coupure sélective des étoiles faibles par magnitude limite du ciel (`limitMag`), combinant la diffusion de la clarté lunaire (`moonGlow`) et des aérosols urbains/désertiques (`dustFactor`).
- **Couronne et rougissement lunaire asservi à la masse d'air** :
  - Rougissement du disque lunaire pondéré par la traversée optique réelle ($1 - e^{-1.2 \cdot \max(\text{AOD},\,0.10) \cdot (X - 1) \cdot 0.8}$).
  - À haute altitude (masse d'air $\approx 1$), le disque conserve sa teinte crème sacrée naturelle (`#f2ecd6`), entouré d'une ample couronne dorée Mie ($4.2 \times r$, `#fcd34d`). La nuance cuivrée/pêche n'apparaît que bas sur l'horizon.
- **Atmosphère saharienne, brume laiteuse diurne & Harmattan** :
  - Restauration du facteur de visibilité physique (`visFactor`) modulant l'intensité du voile d'horizon pour éviter toute coloration kaki par haute visibilité.
  - Remplacement de la teinte jaune canari en plein jour par un dégradé laiteux et délavé (`#cbd5e1`, `#e0f2fe`) fidèle à la diffusion de Mie du sable saharien.
  - Brume diffuse basse nocturne bistre/ambrée (`#3d2e20` en bas de ciel, `#453424` à l'horizon) captant la diffusion lumineuse de la cité et de la Kaaba.
  - Mutualisation du calcul de brume d'aérosols dans la fonction unifiée `computeDustFactor`.
- **Synchronisation native des bannières de widgets (Android)** :
  - Alignement de l'asset vectoriel natif `banner_bg1.svg` sur la charte sans les anciennes collines/dunes obsolètes.
  - Calibrage du positionnement de secours de la mosquée (`tx = 301.6`) pour un affichage immédiat sans aucun saut visuel lors de la synchronisation.

### 🕌 Calculs Astronomiques & Précision Atmosphérique
- **Cohérence physique de l'indice d'observation astronomique** :
  - Déclenchement de la transparence *« Bouchée / Brume de sable »* recentré sur la colonne complète (AOD $\ge 0.6$), le seuil de tempête de sable ($400\,\mu\text{g/m}^3$) ou une visibilité dégradée ($< 5000\,\text{m}$).
  - Dans les conditions de brume sèche à bonne visibilité, le ciel est qualifié d'« Atténuée » avec score pouvant atteindre « Bonne » (plafonné à 79, interdisant la note « Excellente » par ciel poussiéreux).
- **Unification de la colonne d'aérosols** (`calculateAtmosphericExtinction`) :
  - Modélisation de l'AOD effectif plafonnant l'apport des poussières de surface à un maximum de $+30\%$ de l'AOD colonne, garantissant l'exactitude de `sunsetWarmthFactor` sans double compte.

### 🌦️ Météorologie & Robustesse du Moteur
- **Assainissement du créneau « Maint. »** (`getActive24hForecast`) :
  - Renvoi d'un tableau vide `[]` lorsque tous les créneaux horaires sont passés, évitant de rejouer des relevés de la veille.
  - Plancher de probabilité à 60 % sur « Maint. » lors de précipitations effectives avérées (`RAINING_NOW_MIN_POP_PCT`).
- **Sécurisation du cache météo de la bannière** :
  - Intégration de `normalizeCachedWeather` dans `DynamicBanner` pour valider et assainir la structure du cache local avant rendu.
- **Optimisation du code** (`skyBodies.ts`) :
  - Nettoyage des constantes et interfaces orphelines (`SAMPLE_MIN`, `HALF_WINDOW_H`, `THRESH`, `Arc`).

---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `1.1.0` (Code `12`).
- **Synchronisation dynamique intégrale** : Alignement parfait dans `app.json`, `package.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé à 0 erreur.
- **Distribution** : Prise en charge native d'Obtainium et des Releases GitHub avec attribution automatique du badge `Latest`.

---

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.1.0` (Code `12`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% Autonome, sans publicité, sans traçage |
