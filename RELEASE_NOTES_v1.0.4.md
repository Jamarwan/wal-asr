# 🌟 Wal-Asr v1.0.4 · Géométrie Pure du Ta’āmud & Rigueur Astrophysique

Mise à jour d'excellence axée sur la précision gnomonique et géodésique du Ta’āmud ash-Shams, l'extension des caméras d'observation astronomique 3D et le confort d'exploration de la Lune.

---

### 📐 Géométrie Pure & Rigueur Gnomonique du Ta’āmud
- **Nouveau module autonome `taamudGeometry.ts`** : Architecture mathématique pure (zéro dépendance externe) pour le calcul de grand cercle, de projection cartographique azimutale équidistante (Postel) et d'optique gnomonique.
- **Formule de grand cercle de Vincenty sphérique** : Calcul inconditionnellement stable de la distance géodésique et du cap initial vers la Sainte Kaaba sur l'ensemble du globe terrestre $[0^\circ, 180^\circ]$, éliminant toute instabilité numérique aux courtes distances ($c \to 0^\circ$) et aux antipodes ($c \to 180^\circ$).
- **Alignement géodésique strict WGS84** : Synchronisation intégrale avec les coordonnées officielles de référence de `qiblaMath.ts` ($21{,}4225241^\circ\text{ N}, 39{,}8261818^\circ\text{ E}$, altitude $277\text{ m}$).
- **Sécurisation de l'alignement azimutal** : Fonction `angularDifferenceDeg` éliminant toute discontinuité lors du franchissement du méridien Nord ($360^\circ / 0^\circ$).
- **Physique gnomonique exacte de l'ombre au sol** : Restitution directe en millimètres par mètre de gnomon (`shadowMmPerMeter` et `shadowLengthRatio`) dans la télémétrie en temps réel (`TaamudSunQiblaCard.tsx`), offrant un guide terrain immédiat pour le traçage physique de la Qibla.

---

### 🔭 Sphères Célestes 3D & Zoom Décuplé
- **Plage de zoom dynamique considérablement élargie** :
  - **Vue Observateur (`observer`)** : zoom télescopique puissant jusqu'à **$2{,}0^\circ$** de champ de vision (gros plan d'une grande netteté sur la Lune, le Soleil et les étoiles) et recul panoramique *fish-eye* all-sky jusqu'à **$150{,}0^\circ$** (vue globale de la voûte et de l'horizon).
  - **Vue Externe (`external`)** : zoom orbital rapproché jusqu'à **$0{,}05\times$** et recul cosmique profond jusqu'à **$6{,}0\times$**.
- **Dynamique de zoom géométrique fluide** : Progression multiplicative naturelle ($\times 0{,}70$ en zoom avant, $\times 1{,}40$ en zoom arrière) tant aux boutons de commande qu'au pincement tactile (*pinch-to-zoom*).

---

### 🌙 Ergonomie du Guide Lunaire
- **Bouton de repli « Perspective & Surface »** : Ajout d'un bouton de repli au bas du panneau pédagogique dépliable dans l'onglet Lune (`MoonDetailView.tsx`), permettant de refermer instantanément le guide sans avoir à remonter tout en haut de l'écran.

---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `1.0.4` (Code `5`).
- **Synchronisation dynamique intégrale** : Mise à jour synchronisée dans `app.json`, `package.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé à 0 erreur.
- **Mise à jour automatique** : Détection et mise à jour transparente via Obtainium et GitHub Releases.

---

### 📦 Informations sur l'exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.4` (Code `5`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% Autonome, sans publicité, sans traçage |
