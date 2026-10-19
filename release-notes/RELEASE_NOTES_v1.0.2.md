# 🌟 Wal-Asr v1.0.2 · Observatoire Céleste & Précision Liturgique Islamique

Mise à jour majeure consolidant la réactivité de l'Observatoire Céleste 3D, la synchronisation synchrone des critères d'Oumm al-Qura (La Mecque), la fidélité météorologique nocturne WMO/Open-Meteo et l'excellence des calculs astronomiques liturgiques.

---

### 🌌 Observatoire Céleste 3D & Critères d'Oumm al-Qura (La Mecque)
- **Phase réelle dynamique de l'icône lunaire** : Correction dans `MoonNasaImage` et la tuile des Éphémérides (`EphemerisSummaryCard`), où le code de phase catégoriel (8 étapes) écrasait l'angle astronomique continu. L'icône photo NASA reflète désormais fidèlement la fraction réelle exacte (ex. 37% d'illumination au lieu d'une approximation statique à 14%).
- **Orientation rigoureuse du limbe éclairé de la Lune vers le Soleil** : Correction mathématique de la direction d'illumination de la Lune. En position locale observateur (`observer`), le limbe suit fidèlement la tangente au grand cercle céleste ; en vue extérieure (`external`), la projection utilise la ligne droite 3D directe Soleil–Lune, éliminant tout artefact d'inversion dû à la perspective et à la courbure du globe au Nadir.
- **Réactivité instantanée au premier clic** : Élimination complète de la latence de synchronisation d'état (`1-frame useEffect lag`) lors de la sélection des 4 critères astronomiques officiels de La Mecque (*Conjonction géocentrique*, *Coucher du soleil à La Mecque*, *Coucher de la lune*, *Durée de présence / Al-Makth*).
- **Synchronisation synchrone de la double date** : Bascule immédiate dès le premier toucher de la date grégorienne et de la date hégirienne d'Oumm al-Qura, de l'horloge du stepper temporel ainsi que de l'illumination du halo doré actif.
- **Réorientation 3D déterministe (`lookAtAzimuth`)** : Pointage instantané et fluide de la caméra de la voûte céleste vers l'astre cible (alignement Terre-Lune-Soleil ou horizon de La Mecque) calculé sur les coordonnées exactes de l'instant astronomique sélectionné.
- **Mode Plein Écran & Modale Céleste** : Cohérence totale des paramètres de la voûte céleste et des repères cardinaux lors du passage entre la carte intégrée et la modale plein écran.

---

### 🌦️ Précision Météorologique & Nocturne (Open-Meteo & WMO)
- **Alignement strict sur les normes OMM (WMO 1)** : Correction de la classification nocturne du code standard WMO 1 (*« Mainly clear / Few clouds »* ou ciel peu nuageux). La nuit, cette condition est désormais fidèlement libellée **« Peu nuageux »** au lieu d'une nuit dégagée générique.
- **Animation atmosphérique céleste** : Restitution de l'icône Lottie animée de nuages discrets défilant devant le croissant lunaire (`mostly-clear-night`), garantissant une harmonie parfaite entre les observations satellitaires en temps réel et l'affichage liturgique.

---

### 🛠️ Architecture, Typage & Stabilité
- **Version dynamique dans les Paramètres (« À propos »)** : Remplacement de la version statique codée en dur par la version dynamique de l'application (`Version 1.0.2` et `الإصدار ١.٠.٢` en arabe), synchronisée automatiquement avec `app.json` et `package.json`.
- **Validation TypeScript Stricte** : Élimination de toute ambiguïté de structure JSX et passage avec succès de `tsc --noEmit` à 0 erreur.
- **Optimisation du moteur Three.js** : Fluidité 60 fps maintenue lors des rotations tactiles et des bascules de repères Kaaba / Vue locale.

---

### 📦 Informations sur l'exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.2` (Code `3`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% Autonome, sans publicité, sans traçage |
