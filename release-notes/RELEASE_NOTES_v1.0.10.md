# 🌟 Wal-Asr v1.0.10 · Typographie Native des Widgets, Veilleuse AOD & Perfection Multilingue

Mise à jour majeure consacrée au déploiement du moteur de rendu typographique natif des 8 widgets Android (polices de référence Outfit et KFGQPC Uthmanic Hafs), à l'accès direct à la veilleuse de chevet OLED / AOD depuis l'en-tête, à l'internationalisation intégrale du partage de versets coraniques, ainsi qu'aux perfectionnements bilingues et à la numération arabe orientale de la télémétrie du Ta'āmud et des widgets.

---

### 📱 Widgets Android & Typographie Native Haute Fidélité
- **Nouveau Moteur Typographique Dédié (`WidgetTypographyRenderer`)** : Dessin vectoriel haute performance directement sur Bitmaps pour l'ensemble des 8 widgets officiels de l'écran d'accueil, garantissant l'utilisation inaltérable des typographies de référence (`Outfit` Medium, SemiBold, Bold et police sacrée `KFGQPC Uthmanic Hafs`).
- **Indépendance Totale vis-à-vis des Surcouches Constructeurs** : Élimination définitive des substitutions arbitraires de polices imposées par certains fabricants (Samsung OneUI, Xiaomi HyperOS, Google Pixel, etc.).
- **Localisation Arabe Intégrale des Données des Widgets & de la Carte d'Accueil** :
  - Conversion rigoureuse de toutes les métriques en chiffres arabes orientaux : dates grégoriennes et hégiriennes, heures de lever/coucher du soleil, température météo, humidité (`٪`), vitesse du vent (`كم/س`), pourcentages d'avancement (`٪ منقضٍ`), heures et comptes à rebours des marées, et heure de la prière précédente.
  - Traduction automatique du nom de la ville en arabe dans les widgets et sur la carte principale (`PrayerHeroCard`), ex. : « داكار » pour Dakar.
  - Nettoyage et harmonisation des préfixes temporels (`خلال`, `in`, `dans`).

### 🌙 Veilleuse de Chevet & Mode AOD (Always-On Display)
- **Bouton d'Accès Direct dans l'En-tête & Finition Or Wal-Asr 7 Couches** :
  - Nouvel icône-bouton vectoriel OLED dans la barre supérieure de l'application permettant d'activer la veilleuse de chevet d'un simple geste.
  - **Harmonisation Visuelle Précieuse** : Le bouton AOD et le sélecteur de thème partagent désormais la même finition luxueuse : bordure en dégradé d'or métallique officiel Wal-Asr 7 couches (`GoldBorderCard`), arrière-plan dynamique adapté au thème sélectionné (Bleu Pétrole `#00798E`, Café `#6F4E37`, Bordeaux `#7F1734`) et icône couleur crème sacrée Wal-Asr (`#F2E7D2`) inaltérable quel que soit le thème actif.
- **Compatibilité Renforcée Android 13+ (API 33+)** : Enregistrement sécurisé du récepteur d'alimentation secteur (`ACTION_POWER_CONNECTED` / `DISCONNECTED`) avec le drapeau `Context.RECEIVER_EXPORTED` et double niveau de secours applicatif, prévenant toute interruption ou avertissement système.

### 📖 Expérience Coranique, Tafsir & Partage Multilingue
- **Synchronisation Dynamique Trilingue (FR / EN / AR) du Lecteur Coranique** :
  - Résolution de l'alignement de langue à l'ouverture du Saint Coran : lorsque l'application est en français ou en anglais, le modal s'ouvre fidèlement dans la langue sélectionnée sans forcer le mode arabe ni inverser l'orientation RTL.
  - Bascule temps réel lors du changement de langue d'interface depuis la barre d'action supérieure.
- **Masquage Dynamique & Rappel Intelligent de l'Îlot Flottant** :
  - Durant la récitation audio, l'îlot supérieur (onglets de navigation, barre de recherche, sélecteur de langue et de taille) s'escamote automatiquement avec une animation native fluide pour offrir une lecture plein écran 100% immersive.
  - **Bouton Doré Camembert & Rappel par Toucher** : Présence d'un bouton flottant doré circulaire assorti au lecteur avec icône camembert (`pie-chart`) placé au-dessus du lecteur, ainsi que la détection d'un simple appui sur le texte coranique, permettant de faire redescendre temporairement l'îlot pendant 5 secondes (délai automatiquement rafraîchi lors des interactions, avec maintien de visibilité garanti pendant la saisie dans la barre de recherche).
- **Positionnement Idéal du Verset en Récitation** :
  - Chaque verset qui débute se positionne désormais immédiatement en dessous de la barre d'en-tête supérieure sans aucun vide résiduel (`viewPosition: 0, viewOffset: 8`), avec marge supérieure optimisée (`paddingTop: 8`) pendant la récitation pour une ergonomie de lecture parfaite.
- **Accès Rapide au Sélecteur de Sourates** :
  - Un simple clic sur le badge/onglet « *Sourates (114)* » dans la barre d'onglets supérieure ouvre directement la modale de sélection complète des sourates (`SurahPickerModal`).
- **Harmonisation Visuelle des Badges de Favoris** :
  - Les badges de versets de l'onglet Favoris arborent désormais le fond plein officiel du thème (`theme.badgeBg` : Bleu Pétrole `#00798E` en mode clair, Émeraude Nuit `#0F4D44` en mode sombre) avec typographie en crème sacrée Wal-Asr (`#F2E7D2`) et contour or métallique, garantissant une lisibilité et un éclat luxueux.
- **Localisation Arabe Intégrale du Mini-Lecteur Audio (`QuranMiniPlayer`)** :
  - Traduction arabe canonique du sélecteur de vitesse de lecture avec chiffres arabes orientaux (`١×`, `١٫٢٥×`, etc.).
  - Traduction des indicateurs de fin et du minuteur de veille (`نهاية السورة` / `مؤقت` / `مؤقت النوم`).
  - Affichage du volume sonore en numération arabe orientale (`٦٧٪`).
  - Modal de programmation du sommeil entièrement traduit et agencé en RTL.
- **Révision Typographique & Orthographique des Traductions Françaises du Coran** :
  - **Sourate 20 (Tâ-Hâ), verset 40** : Correction de la coquille « *vœilà* » en « *voilà* » et de « *afin que son oil se réjouisse* » en « *afin que son œil se réjouisse* ».
  - **Sourate 2 (Al-Baqarah), verset 270** : Correction de « *vœus* » en « *vous* » et de « *le vou* » en « *le vœu* ».
- **Partage Multilingue de Versets (`VerseShareModal`)** : Prise en charge native et intégrale des exports texte et image vectorielle en trois langues :
  - **Anglais** : `Surah [Nom] ([Romanisé]) [X:Y]`, traduction anglaise, et filigrane officiel `✦ Shared from Wal-Asr`.
  - **Arabe** : `سورة [الاسم] [X:Y]`, texte coranique sacré et filigrane officiel `✦ مشارك عبر والعصر`.
  - **Français** : `Sourate [Nom] ([Romanisé]) [X:Y]`, traduction française, et filigrane officiel `✦ Partagé depuis Wal-Asr`.
- **Alignement Automatique de la Langue du Coran** : Dans l'onboarding et les paramètres, la langue des traductions coraniques s'harmonise automatiquement avec la langue de l'interface (`en` pour anglais, `ar_only` pour arabe, `fr` pour français), évitant l'affichage involontaire des sous-titres français lors d'une sélection en langue étrangère.
- **Navigation & Repères Liturgiques** : Libellés bilingues et arabes adaptés pour les cartes de Hizb, de Juz, de prosternations (Sajda) et pour le verset du jour.

### ☀️ Visualisations Vectorielles Interactives du Ta'āmud & Géodésie Céleste
- **Nouveau Module Vectoriel Dédié (`TaamudCharts`) & Barre d'Onglets à 5 Modes** :
  - Intégration d'un sélecteur interactif permettant de basculer instantanément avec animation native entre 5 visualisations astronomiques et géométriques de haute précision :
    1. **Dôme Céleste** : Voûte céleste d'horizon naturelle avec l'arche diurne Est-Zénith-Ouest et les cartouches de lever et coucher de soleil animés par Lottie.
    2. **Courbe Solaire 24h (`TaamudAltitudeChart`)** : Trajectoire diurne continue minute par minute (00h à 24h), seuil crépusculaire civil (-6°), aire diurne ensoleillée, heures réelles de lever/coucher et point culminant zénithal à **89°58'** (La Mecque) ou local avec halo doré rayonnant, recalculée dynamiquement pour les coordonnées GPS exactes ou la Sainte Kaaba.
    3. **Boussole de l'Ombre (`TaamudShadowCompass`)** : Cadran azimutal 360° gnomonique matérialisant en direct l'ombre portée en bleu cyan ($Az_{\text{ombre}} = Az_{\text{soleil}} + 180^\circ$) et la flèche d'or de la Qibla, apportant la démonstration physique absolue de l'alignement sacré vers La Mecque.
    4. **Zénith Kaaba (`TaamudZenithGnomon`)** : Perspective en coupe latérale à La Mecque modélisant les rayons verticaux à $90^\circ$ descendant sur le gnomon et la Sainte Kaaba, illustrant la disparition quasi-totale de l'ombre au sol ($\approx 0{,}5\text{ mm}$ par mètre).
    5. **Carte de Visibilité Mondiale (`TaamudVisibilityMap`)** : Projection cartographique azimutale équidistante (Postel) centrée sur la Kaaba modélisant le disque diurne terrestre ($90{,}8^\circ$), le terminateur jour/nuit et la position géodésique du fidèle avec le tracé du grand-cercle direct et le badge dynamique d'observabilité locale.
- **Contrastes Élevés & Haute Visibilité Céleste** :
  - Harmonisation des contrastes typographiques au sein des instruments célestes avec du blanc pur éclatant (`#FFFFFF`), de l'or solaire rayonnant (`#FDE047`) et de l'ardoise claire (`#CBD5E1`), garantissant une lisibilité parfaite des axes, légendes et graduations quel que soit le thème actif (Clair ou Sombre).
- **Numération Arabe Orientale Exhaustive** : Rendu des données numériques et angulaires en chiffres arabes orientaux en interface arabe : citation coranique (`٢٥:٤٥-٤٦`), cycle céleste (`دورة عام ٢٠٢٧`), horodatages (`١٢:١٧` بتوقيت مكة), rapport métrique de l'ombre (`الظل ٠٫٥٠×`) et altitude solaire (`٥٦٫٣٠°`).
- **Traductions Anglaises du Schéma Vectoriel Interactif** : Intégration complète des libellés du gnomon (`Shadow`, `Qibla Axis`, `Qibla Direction = Sun Direction`).
- **Alignements RTL Structurés** : Ancrage à droite (`flex-end`) des cartouches d'horodatage et des tuiles d'observation gnomonique.

### 🔔 Horaires de Prière, Notifications & Décompte Dynamique
- **Décompte Précis en Secondes dans la Dernière Minute** : Élimination définitive de l'affichage « `dans 0 mn` » au profit d'un compte à rebours précis en secondes (`dans 59 s` ... `dans 1 s`, `in 59s`, `خلال ٥٩ ث` avec chiffres arabes orientaux) sur la carte d'accueil (`PrayerHeroCard`), le bandeau et la liste détaillée des horaires, avec synchronisation dynamique de l'horloge interne à 1 seconde.
- **Clarté du Compte à Rebours** : Masquage du timestamp système natif au profit de l'affichage net du compte à rebours précis et du nom de la prière dans la notification permanente et les rappels.
- **Formulation Arabe Canonique** : Formatage soigné du temps restant en arabe (`خلال X س و Y د`).

### 🌅 Dynamique Céleste de la Bannière & Synchronisation de l'Horizon
- **Immersion et Disparition Exacte au Maghrib** : Calibrage rigoureux de la vitesse d'immersion sous l'horizon (`pxPerDegBelow: 225`) et du fondu d'extinction (`smoothstep(-0.22, 0.4, alt)`), garantissant que le disque solaire et son éclat disparaissent complètement sous le sol désertique à l'instant précis du Maghrib ($Alt \le -0.22^\circ$), en parfaite cohérence avec le décompte de la prière et la carte céleste.
- **Harmonisation d'Approche avec la Carte Céleste** : Ajustement de la projection altimétrique diurne (`p = 0.55`) pour que le premier contact du Soleil avec l'horizon (~$1{,}7^\circ$) concorde fidèlement avec la ligne d'horizon du graphique céleste méridien.
- **Généralisation Lunaire** : Application des mêmes lois physiques au coucher de la Lune pour une immersion et une extinction impeccables.

---


### 🛠️ Architecture, Versioning & Déploiement
- **Maintien de la Version Officielle** : Version `1.0.10` (Code `11`).
- **Centralisation Canonique des Release Notes** : Rassemblement de l'ensemble des notes de version dans le répertoire dédié `release-notes/` à la racine du projet et adaptation du pipeline CI/CD GitHub Actions (`.github/workflows/release.yml`).
- **Validation TypeScript Stricte** : `tsc --noEmit` validé à 0 erreur.
- **Distribution** : Prise en charge native d'Obtainium et des Releases GitHub avec compilation CI/CD automatique.

---

### 📦 Informations sur l'exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.10` (Code `11`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% Autonome, sans publicité, sans traçage |
