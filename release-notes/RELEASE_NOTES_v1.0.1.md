# 🌟 Wal-Asr v1.0.1 · Observatoire Céleste & Précision Liturgique

Mise à jour majeure apportant des améliorations ergonomiques significatives sur le module du Saint Coran, une refonte de la lisibilité du Globe 3D en mode clair, le perfectionnement du repère de la Sphère Céleste et l'harmonisation typographique des compteurs.

---

### 📖 Saint Coran & Modale de Sélection de Versets
- **Résolution du défilement de fin de sourate** : Correction du calcul de hauteur native permettant de faire défiler et d'atteindre avec certitude les tout derniers versets des longues sourates (ex. versets 76 et 77 de la sourate *Al-Furqan*).
- **Aération et confort visuel** : Ajout d'une marge généreuse de plus de 44 px au bas de la grille des versets, offrant une respiration visuelle naturelle au-dessus de la bordure arrondie dorée.
- **Fluidité de navigation** : Pré-rendu optimisé des blocs de versets pour un affichage instantané sans scintillement.

---

### 🌍 Globe Terrestre 3D & Terminateur Solaire (Cesium)
- **Alignement strict sur la Charte Wal-Asr** : Harmonisation des contrastes en Mode Clair (*Light Mode*) et Mode Sombre (*Dark Mode*). Les textes, sélecteurs d'orbite, boutons de stepper temporel et horloges sont désormais parfaitement lisibles sur fond spatial.
- **Horloge locale et Mecquoise** : Affichage net de la date en Or Métallique 7-stops et du fuseau horaire UTC/Riyadh en Crème Wal-Asr (`#F2E7D2`) avec chiffres tabulaires anti-tronquage.

---

### 🌌 Sphère Céleste 3D & Carte du Ciel Nocturne
- **Cadres tactiles élargis** : Agrandissement ergonomique des capsules de sélection d'astres pour un toucher aisé et réactif au pouce sur smartphone.
- **Bascule interactive Soleil / Lune** : Synchronisation immédiate de l'orientation de caméra et de la télémétrie astrométrique DMS lors du changement d'astre cible.
- **Contraste de phase lunaire chirurgical** : Élimination du halo brumeux diffus sur la carte du ciel au profit d'un disque sombre profond et d'un liseré céleste délicat, révélant le croissant illuminé avec une netteté remarquable.

---

### ⏱️ Harmonisation Typographique & Langue
- **Standardisation des unités de temps** : Remplacement de l'abréviation `"m"` par la graphie française officielle **`"mn"`** sur tous les comptes à rebours de prière (carte Hero, liste des horaires, widget AOD, marées océaniques, visibilité du croissant et éphémérides).

---

### ⚙️ Automatisation & Déploiement
- **Pipeline CI/CD GitHub Actions** : Intégration du workflow automatisé de compilation et de publication Release APK dans le cloud.
- **Compatibilité Obtainium** : Prise en charge des mises à jour directes transparentes sur smartphone Android.

---

### 📦 Informations sur l'exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.1` (Code `2`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% Autonome, sans publicité, sans traçage |
