<div align="center">

<img src="assets/01_walasr.png" width="160" height="160" alt="Wal-Asr Icon" style="border-radius: 36px;" />
<br><br>
<img src="assets/walasr-logo-gold-header.png" width="340" alt="Wal-Asr Logo" />

# وَالْعَصْرِ

![Wal-Asr Badge](https://img.shields.io/badge/Wal--Asr-%D9%88%D9%8E%D8%A7%D9%84%D8%B9%D9%8E%D8%B5%D9%92%D8%B1%D9%90-0F4D44?style=for-the-badge)
[![React Native](https://img.shields.io/badge/React_Native-0.83-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo_SDK-55-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-GNU_GPLv3-0F4D44.svg?style=for-the-badge)](LICENSE.md)

<p>
  <b>Observatoire céleste, Détection du Hilal & Rapports d'observation en temps réel, Horaires de prière islamiques de très haute précision, Saint Coran avec récitation audio, 8 Widgets Android, Cosmologie coranique, Concordance Fiqh & Astronomie et Alignement solaire de la Qibla (<i>Ta'āmud</i>).</b>
</p>

<p align="center">
  <a href="https://github.com/Jamarwan/wal-asr/releases/latest/download/walasr.apk"><img src="assets/badges/github.png" height="42" alt="GitHub Releases" /></a>&nbsp;
  <a href="https://apps.obtainium.imranr.dev/redirect?r=obtainium://app/%7B%22id%22%3A%22com.walasr.app%22%2C%22url%22%3A%22https%3A%2F%2Fgithub.com%2FJamarwan%2Fwal-asr%22%2C%22author%22%3A%22Jamarwan%22%2C%22name%22%3A%22Wal-Asr%22%7D"><img src="assets/badges/obtainium.png" height="42" alt="Obtainium" /></a>&nbsp;
  <a href="https://github.com/Jamarwan/wal-asr/releases"><img src="assets/badges/fdroid.png" height="42" alt="F-Droid" /></a>&nbsp;
  <a href="https://github.com/Jamarwan/wal-asr/releases"><img src="assets/badges/googleplay.png" height="42" alt="Google Play" /></a>&nbsp;
  <a href="https://github.com/Jamarwan/wal-asr/releases"><img src="assets/badges/appstore.png" height="42" alt="App Store" /></a>
</p>

<p>
  <b>Langues / Languages / اللغات :</b><br>
  <b>Français</b> • <a href="README.en.md">English</a> • <a href="README.ar.md">العربية</a>
</p>

</div>

---

<details open>
<summary><b>Sommaire</b> <i>(Cliquer pour afficher / naviguer)</i></summary>

<br>

- [**Aperçus de l'Application**](#apercus)
- [**À propos & Vocation**](#a-propos)
  - [Une résonance symbolique forte (Verset 3:103 et Sourate 103)](#a-propos-vocation)
- [**Fonctionnalités Majeures**](#features)
  - [1. Horaires de Prière & Précision Astronomique](#features-prayer)
  - [2. Observatoire Solaire, Terre Spatiale & Alignement Qibla (*Ta'āmud*)](#features-solar)
  - [3. Cosmologie Coranique · Espace & Temps (CTA Déployable)](#features-cosmology)
  - [4. Module Saint Coran Complet (Récitation audio & AyahPicker)](#features-quran)
  - [5. Mode AOD / OSD (Always-On Display) · Veilleuse Céleste](#features-aod)
  - [6. Boussole Qibla Gyroscopique WGS 84 & Capteurs 9-Axes](#features-compass)
  - [7. Éphémérides Célestes & Architecture de Rendu Lunaire NASA (SVS 4310)](#features-ephemeris)
  - [8. Observatoire du Nouveau Croissant (*Hilal*) & Rapports du 29ᵉ Soir](#features-hilal)
  - [9. Météo Ouverte, Satellites en Direct & Marées Océaniques](#features-weather)
  - [10. Concordance Astronomie & Fiqh — Expertise & Rapports PDF](#features-concordance)
  - [11. Paramètres & Vocation Universelle (CTAs Déployables GoldBorder)](#features-settings)
  - [12. Notifications & Notification Permanente](#features-notifications)
  - [13. Calculateur Universel de Zakat al-Maal (Or, Argent & Multi-Devises)](#features-zakat)
  - [14. Études Doctrinales & Recherches Astronomiques (Téléchargements)](#features-studies)
- [**Les 8 Widgets Android Natifs**](#widgets)
- [**Charte Graphique & Design System**](#design-system)
  - [Les 4 Piliers Chromatiques Inviolables](#design-colors)
  - [Dégradé d'Or 7-Stops (GoldBorderCard)](#design-gold)
  - [Variantes Thématiques d'Or](#design-themes)
- [**Architecture du Projet**](#architecture)
- [**Stack Technique**](#stack)
- [**Scripts et Outils**](#scripts)
- [**Téléchargements & Stores**](#telechargements)
- [**Installation & Prise en Main**](#installation)
- [**Code de Conduite**](#code-de-conduite)
- [**Licence**](#license)

</details>

---

<a id="apercus"></a>
## Aperçus de l'Application

<div align="center">

| Tableau de Bord | Heures de Prière | Calendrier Hégirien | Météo |
| :---: | :---: | :---: | :---: |
| <img src="assets/screenshots/sc_fr/sc_1.png" width="220" alt="Tableau de Bord" /> | <img src="assets/screenshots/sc_fr/sc_2.png" width="220" alt="Heures de Prière" /> | <img src="assets/screenshots/sc_fr/sc_3.png" width="220" alt="Calendrier Hégirien" /> | <img src="assets/screenshots/sc_fr/sc_4.png" width="220" alt="Météo" /> |

<br>

| Saint Coran | Bordeaux Impérial | Café Précieux | Mode Sombre |
| :---: | :---: | :---: | :---: |
| <img src="assets/screenshots/sc_fr/sc_5.png" width="220" alt="Saint Coran" /> | <img src="assets/screenshots/sc_fr/sc_6.png" width="220" alt="Bordeaux Impérial" /> | <img src="assets/screenshots/sc_fr/sc_7.png" width="220" alt="Café Précieux" /> | <img src="assets/screenshots/sc_fr/sc_8.png" width="220" alt="Mode Sombre" /> |

</div>

---

<a id="a-propos"></a>
## À propos

> **بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ**  
>  
> **وَٱعْتَصِمُوا۟ بِحَبْلِ ٱللَّهِ جَمِيعًۭا وَلَا تَفَرَّقُوا۟ ۚ وَٱذْكُرُوا۟ نِعْمَتَ ٱللَّهِ عَلَيْكُمْ إِذْ كُنتُمْ أَعْدَآءًۭ فَأَلَّفَ بَيْنَ قُلُوبِكُمْ فَأَصْبَحْتُم بِنِعْمَتِهِۦٓ إِخْوَٰنًۭا وَكُنتُمْ عَلَىٰ شَفَا حُفْرَةٍۢ مِّنَ ٱلنَّارِ فَأَنقَذَكُم مِّنْهَا ۗ كَذَٰلِكَ يُبَيِّنُ ٱللَّهُ لَكُمْ ءَايَٰتِهِۦ لَعَلَّكُمْ تَهْتَدُونَ ﴿١٠٣﴾**  
>  
> *« Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux »*  
> *« Et cramponnez-vous tous ensemble au «Habl» (câble) d'Allah et ne soyez pas divisés ; et rappelez-vous le bienfait d'Allah sur vous : lorsque vous étiez ennemis, c'est Lui qui réconcilia vos cœurs. Puis, par Son bienfait, vous êtes devenus frères. Et alors que vous étiez au bord d'un abîme de Feu, c'est Lui qui vous en a sauvés. Ainsi Allah vous montre Ses signes afin que vous soyez bien guidés. »*  
> — **Sourate Āli 'Imrān (3:103)**

<a id="a-propos-vocation"></a>
### Une résonance symbolique forte
Ce commandement divin à l'union sacrée porte le **numéro 103**, faisant écho direct au numéro de la **Sourate 103 (*Al-Asr*)** !

> **بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ**  
>  
> **وَالْعَصْرِ ﴿١﴾ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ ﴿٢﴾ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ ﴿٣﴾**  
>  
> *« Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux »*  
> *« Par le Temps ! L’homme est certes, en perdition, sauf ceux qui croient et accomplissent les bonnes œuvres, s’enjoignent mutuellement la vérité et s’enjoignent mutuellement l’endurance. »*  
> — **Sourate Al-ʿAsr (103)**

Ces versets illustrent parfaitement la vocation de **Wal-Asr** : rassembler les croyants dans l'unité de l'adoration en mettant la plus haute exactitude scientifique au service de la ponctualité des prières et de la méditation du Saint Coran.  
Si la Sainte Kaaba scelle déjà l'unité spatiale des fidèles par la Qibla, Wal-Asr œuvre pour leur convergence temporelle : pallier tout décalage et surmonter toute division afin d'harmoniser la communauté sous l'égide d'un seul et même calendrier lunaire hégirien, au diapason de la Mère des Cités (*Umm al-Qurā*).

Conçue dans un esprit d'autonomie et de pureté, l'application fonctionne de manière **100% autonome et hors-ligne** pour tous ses calculs de prières, d'éphémérides et de géodésie céleste, **sans publicité, sans tracking invasif et sans clé d'API payante**.

---

<a id="features"></a>
## Fonctionnalités Majeures

<a id="features-prayer"></a>
### 1. Horaires de Prière & Précision Astronomique
- **Moteur de calcul local** : Port TypeScript natif d'`adhan-js` exécutant tous les calculs astronomiques directement sur le processeur de l'appareil.
- **Prières canoniques & Sunnah** : Fajr, Shourouq (lever du soleil), Dhuhr, Asr, Maghrib, Isha, ainsi que le milieu de la nuit et le dernier tiers pour Tahajjud.
- **Méthodes de calcul internationales certifiées** :
  - Ligue Islamique Mondiale (MWL)
  - Umm Al-Qura (La Mecque / Cité du Roi Abdulaziz KACST)
  - Autorité Générale Égyptienne de l'Arpentage (EGAS)
  - Union des Organisations Islamiques de France (UOIF / 12°, 15°, 18°)
  - Présidence des Affaires Religieuses de Turquie (Diyanet)
  - Société Islamique d'Amérique du Nord (ISNA)
  - Université des Sciences Islamiques de Karachi
  - Institut de Géophysique de Téhéran, conventions du Golfe, Algérie, Maroc, Tunisie, etc.
- **Écoles juridiques (Madhhab pour l'Asr)** : Standard (Shafi'i, Maliki, Hanbali – ombre = 1x) ou Hanafi (ombre = 2x).
- **Compte à rebours dynamique** vers la prochaine prière et barre de progression temporelle interactive.

<a id="features-solar"></a>
### 2. Observatoire Solaire & Terre Spatiale (NASA SDO, DSCOVR & Globe 3D Temps Réel) · Alignement Qibla (*Ta'āmud*)
- **Simulateur Photoréaliste Globe Terrestre 3D & Terminateur Solaire (`CesiumGlobeCard` & `CesiumCosmicGlobeModal`)** :
  - **Moteur Graphique 3D WebGL Accéléré** : Modélisation photoréaliste de la sphère terrestre avec halo atmosphérique diffusif (Rayleigh/Mie), rotation tactile libre multi-axes avec inertie fluide, zoom à deux doigts (*pinch-to-zoom*) et centrage automatique sur les coordonnées géographiques de l'observateur.
  - **Imagerie Satellitaire NASA Multi-Missions en Direct (Actualisation automatique toutes les 15 minutes)** :
    - Connexion directe au service mondial **NASA GIBS** (*Global Imagery Browse Services* via protocole WMS haute résolution).
    - **Empilement sans coupure (*Seamless Multi-Pass Stacking*)** combinant les satellites en orbite polaire : **VIIRS Suomi-NPP**, **VIIRS NOAA-20** (orbite décalée de 50 min comblant les espaces inter-orbites) et **MODIS Terra** (qui comble à 94,1 % la bande Pacifique / antiméridien traditionnellement non balayée lors des passages simples).
    - **Passages du jour ($J_0$) en temps quasi-réel** : Intégration dynamique des nouveaux survols satellites au fil de la journée au fur et à mesure de leur traitement par la NASA (~1 à 2 h après le survol).
    - **Base haute résolution Blue Marble** sous-jacente garantissant une couverture terrestre continue sans aucune coupure, combinée à un algorithme de compositing en mémoire (`overlayStack`) avec seuil anti-bruit JPEG adaptatif ($> 36$).
  - **Terminateur Solaire & Éclairage Jour/Nuit Astronomique en Direct (Recalcul toutes les 60 secondes)** :
    - Calcul en temps réel des coordonnées équatoriales et du point sub-solaire zénithal ($\alpha, \delta$) via `astronomy-engine`.
    - Positionnement physique 3D de la source lumineuse solaire dans le repère terrestre, matérialisant en continu l'ombre nocturne, la zone diurne et la ligne du crépuscule.
    - Badge HUD haute précision avec horodatage UTC dynamique (`NASA VIIRS · MAJ HH:MM UTC`).
  - **Sélecteur Dynamique Double Vue (Locale vs Sainte Kaaba)** : Bascule instantanée entre la vue locale (coordonnées GPS de l'observateur) et la vue sacrée sur la Sainte Kaaba à La Mecque (`KAABA_LAT`, `KAABA_LNG`), avec recentrage instantané de la Terre.
  - **Horloge Dynamique Géolocalisée & Stepper Temporel** :
    - Bloc date et heure en direct synchronisé sur le fuseau horaire de la localisation choisie (heure locale de l'appareil en mode `Locale`, heure officielle de La Mecque `Asia/Riyadh` UTC+3 en mode `Kaaba`).
    - Stepper temporel complet (`◀◀` -24h, `◀` -1h, `⏸/▶` pause/live, `▶` +1h, `▶▶` +24h) recalculant et animant le terminateur solaire et l'éclairage jour/nuit en direct sur le globe.
  - **Double Intégration Visuelle & Mode Pleine Largeur Sans Bordure (`borderless`)** :
    - *Mode Pleine Largeur Épuré (`borderless={true}`)* : Affichage fluide « edge-to-edge » sans cadres dorés imbriqués (`GoldBorderCard`), harmonisé avec la présentation du module d'Oumm al-Qura (`SaudiUmmAlQuraCard`).
    - *Rythme Vertical Calibré & Séparateurs Élégants (`sectionDivider`)* : Séparation subtile via des lignes fines semi-transparentes (`rgba(255, 255, 255, 0.08)`) associées à une marge rigoureusement symétrique de **18 px au-dessus et 18 px en-dessous** (`marginVertical: 18`, compensation du padding d'en-tête via `sectionDividerBeforeAstres: { marginBottom: 12 }` et `mainCard: { marginBottom: 0 }`, padding de sécurité `paddingBottom: 6` sur les notes exégétiques), garantissant une aération visuelle optimale et prévenant toute collision d'éléments.
    - *Bouton flottant bas-gauche (`floatBtnLeft`)* : Bouton discret semi-transparent en bas à gauche sur le globe ouvrant l'exploration plein écran (`CesiumCosmicGlobeModal`).
- **Sphère Céleste 3D & Repère Topocentrique (Vue Locale & Sainte Kaaba) (`CelestialSphereCard` & `CelestialSphereModal`)** :
  - **Repère Topocentrique d'Horizon en Temps Réel (Three.js WebGL)** :
    - Modélisation tridimensionnelle de la voûte céleste avec l'observateur situé au centre absolu $(0,0,0)$ sur le plan d'horizon local ($Alt = 0^\circ$).
    - **Sélecteur Dynamique Double Vue** : Bascule instantanée entre la vue locale (coordonnées GPS du fidèle) et la vue sacrée depuis la Sainte Kaaba à La Mecque (`KAABA_LAT`, `KAABA_LNG`), avec recalculs astronomiques intégraux à la seconde.
    - Matérialisation des points cardinaux géodésiques 3D en haute définition : Nord (axe rouge), Sud (axe bleu), Est, Ouest avec flèches et repères textuels tridimensionnels agrandis et parfaitement cadrés.
    - Axe vertical Zénith ($+90^\circ$) / Nadir ($-90^\circ$) et butée physique d'horizon : le basculement vers le haut est verrouillé à l'horizon ($\min(rotX) = -elevAngle$), empêchant toute vue par-dessous le disque terrestre.
    - Contrôle gestuel tactile : rotation orbitale libre à 360° avec amortissement d'inertie fluide et zoom à deux doigts (*pinch-to-zoom*).
  - **Corps Célestes & Trajectoires Diurnes sur 24 Heures** :
    - **Soleil** : Texture PNG photoréaliste officielle haute résolution, rayon vecteur lumineux dirigé vers l'observateur et tracé continu du cercle diurne complet sur 24h.
    - **Lune** : Texture lunaire NASA SVS 4310 exacte sélectionnée parmi les 236 photographies réelles via `getMoonView(date, lat, lon)` et orientée avec l'angle de rotation physique calibré (`rotationDeg`), rayon lunaire pointant l'observateur et spline 3D de sa course diurne fermée, avec statut d'horizon en direct (« Visible » ou « Sous horizon »).
    - **Planètes du Système Solaire** : Mercure, Vénus, Mars, Jupiter, Saturne avec ses anneaux, Uranus, Neptune et Pluton projetées avec leurs textures réalistes authentiques et leurs labels nominatifs selon leurs coordonnées horizontales ($Alt, Az$) calculées par `astronomy-engine`.
    - **Étoiles Authentiques du Ciel (`BRIGHT_STARS`)** : Sirius, Bételgeuse, Rigel, Véga, Arcturus, Aldébaran, Capella, Procyon, Canopus, Polaire, etc. modélisées selon leurs couleurs spectrales réelles (Harvard O-B-A-F-G-K-M), leurs aigrettes de diffraction télescopique (✦) et leurs noms géodésiques en temps réel.
    - **Grille Céleste Discrète & Graduations d'Altitude** : Réseau de coordonnées horizontales aérien et semi-transparent (opacité calibrée à 10-20% pour ne pas encombrer la scène), anneaux d'altitude (+15° à +75°, -15° à -75°) enrichis de **graduations d'altitudes textuelles** le long des méridiens (`+60°`, `+45°`, `+30°`, `+15°`, `-15°`, `-30°`, etc.) et ticks horizontaux d'astrolabe.
  - **Télémétrie Astrométrique DMS & Bandeau Crépusculaire avec Plages Horaires** :
    - Coordonnées horizontales d'une précision chirurgicale en Degrés, Minutes et Secondes d'arc ($Alt: \pm DD^\circ MM' SS''$, $Az: DDD^\circ MM' SS''$) actualisées à la seconde.
    - Détection automatique de la phase crépusculaire (Jour, Crépuscule civil, nautique, astronomique ou Nuit complète) avec **sa plage horaire exacte affichée à droite** du bandeau (ex: `06:56 — 07:33`, `08:04 — 19:09`, `20:53 — 06:21`).
  - **Contrôles Temporels Interactifs & Double Affichage** :
    - Stepper temporel : `◀◀` (-1 jour), `◀` (-1 heure), `▶/⏸` (Bascule Temps réel / Pause), `▶` (+1 heure), `▶▶` (+1 jour).
    - Barre d'options rapides directement sous le canevas : filtrage des planètes, étoiles, grille azimutale/altitudinale et modale des paramètres étendus.
    - Double mode d'affichage : intégration fluide pleine largeur sans bordure (`borderless`) dans `SunDetailView` et modale immersive plein écran (`CelestialSphereModal`) avec StatusBar translucide et design trilingue (FR / EN / AR avec support RTL).
    - **100% Autonome & Hors-Ligne** : Toutes les textures sont intégrées en base64 au cœur de l'application, sans aucune dépendance réseau.
- **Observatoire Solaire Dynamique NASA SDO (`SunDetailView`)** :
  - **Flux direct en quasi-temps réel (Goddard Space Flight Center)** : 3 canaux scientifiques commutables instantanément (HD calibré, Taches solaires actives du jour via *HMI Continuum*, et Couronne magnétique d'extrême ultraviolet à 1 million de degrés via *AIA 171 Å*).
  - **Orientation céleste à l'instant T (Angle Parallactique $q$)** : Calcul trigonométrique en temps réel orientant le disque solaire à la seconde près selon les coordonnées GPS de l'observateur pour reproduire l'inclinaison apparente exacte vue dans le ciel local.
- **Vue Inverse : La Terre vue du Soleil (NASA DSCOVR / EPIC)** :
  - **Imagerie depuis le Point de Lagrange L1** : Clichés polychromatiques de la Terre entière capturés par le satellite DSCOVR à **1,5 million de kilomètres**, positionné directement entre le Soleil et la Terre.
  - **Coordonnées du Zénith Solaire (Point Sub-Solaire)** : Calcul en direct de la latitude et de la longitude géographiques où le Soleil est à la verticale absolue ($90^\circ$ au zénith) lors de la prise de vue, avec classification géographique automatique de la région illuminée (Péninsule Arabique, Afrique, Europe, Asie, Amériques, Océans).
  - **Cartes Télémétriques DSCOVR L1 (`GoldBorderCard`)** :
    - *Position Observatoire L1* : Télémétrie orbitale (~1,5 M km au point de Lagrange L1, équilibre gravitationnel Terre-Soleil, champ de vision polychromatique EPIC).
    - *Phase Terrestre vue du Soleil* : Disque terrestre 100% illuminé (*Pleine Terre / Full Earth*), angle de phase $\approx 0^\circ$ à $180^\circ$ du Soleil, contraste géométrique de réflexion.
  - **Stepper Temporel Interactif (◀ / ▶)** : Navigation tactile fluide image par image permettant d'observer la Terre tourner sous le Soleil sur une rotation complète de 24 heures.
- **Instrumentation Scientifique : Éphémérides Solaires NASA JPL Horizons (`JplHorizonsSolarCard`) — Modèle DE440** :
  - **Précision Astrométrique Millimétrique** : Calcul géocentrique et topocentrique conforme aux algorithmes du Jet Propulsion Laboratory (JPL) de la NASA (éphémérides planétaires DE440 / IAU SOFA).
  - **Coordonnées Équatoriales & Ascension Droite / Déclinaison ($\alpha, \delta$)** : Coordonnées astronomiques d'époque en direct avec angle horaire local.
  - **Point Sub-Solaire & Zénith Direct** : Localisation géographique exacte (latitude, longitude, région) du point où le Soleil frappe la Terre à $90^\circ$ au zénith, distance orthodromique grand-cercle par rapport à la ville de l'utilisateur.
  - **Temps de Lumière ($\tau$) & Vitesse Radiale ($dr/dt$)** : Délai exact mis par les photons solaires pour atteindre la Terre ($8\text{m } 18\text{s}$) et vitesse d'éloignement/rapprochement orbital en km/s.
  - **Orientation du Disque Solaire ($P$) & Angle Parallactique ($q$)** : Angle de position du pôle nord solaire ($P$) et rotation apparente du disque par rapport au zénith de l'observateur.
  - **Diamètre Angulaire Apparent & Latitude Héliographique ($B_0$)** : Diamètre angulaire apparent en minutes et secondes d'arc et inclinaison du centre du disque solaire.
  - **Design Conforme Wal-Asr** : `GoldBorderCard`, palette Crème `#F2E7D2` / Émeraude / Or 7-stops, typographie Outfit, bilingue FR / EN / AR avec support RTL natif.
- **Alignement Solaire Sacré de la Qibla (*Ta'āmud ash-Shams*) (`TaamudSunQiblaCard`)** :
  - **Moteur Temporel Dynamique & Formulations Contextuelles (`getDynamicTaamudExplanation` dans `src/lib/taamudService.ts`)** : Calcul trigonométrique prédictif en temps réel du passage du Soleil à la verticale absolue de la Sainte Kaaba (les **28 mai** à 12h18 et **16 juillet** à 12h27 heure de La Mecque). L'application détermine automatiquement si les dates sont passées pour l'année en cours, imminentes avec compte à rebours jours/heures/minutes, ou programmées pour l'année suivante, en adaptant avec rigueur les formulations théologiques et scientifiques en français, anglais et arabe.
  - **Haute précision astrométrique DMS** : Télémétrie en degrés, minutes et secondes d'arc :
    - Hauteur solaire zénithale : $89^\circ 58' 16''$ ($89.9712^\circ$)
    - Déclinaison solaire : $+21^\circ 27' 04''$
    - Écart au zénith parfait : $0^\circ 01' 44''$
    - Ombre projetée : $< 0.5\text{ mm}$ (absence totale d'ombre physique)
  - **Graphique vectoriel interactif SVG** : Modélisation en direct de l'axe solaire, de l'azimut et de l'alignement universel de la Qibla par l'ombre inversée.
- **Tableau Comparatif des Éphémérides 2024–2035 (`TaamudEphemerisHistoryCard`)** :
  - Carte CTA déployable modélisant les 24 passages du Soleil au zénith de la Kaaba sur plus d'une décennie avec scrollbar tactile dédiée, date grégorienne, heure exacte UTC et La Mecque, hauteur d'élévation ($89.97^\circ$) et confirmation de l'absence d'ombre.
- **Verset Coranique de l'Enroulement Cosmique (`ZumarVerseCard`)** :
  - Méditation du verset sacré de la **Sourate Az-Zumar (39:5)** (*Yukawwiru al-layla 'alā an-nahār...* / *« Il enroule la nuit sur le jour et enroule le jour sur la nuit, et Il a assujetti le soleil et la lune, chacun poursuivant sa course jusqu'à un terme fixé... »*) précédant harmonieusement le Globe 3D Cesium et la Sphère Céleste Three.js.

<a id="features-cosmology"></a>
### 3. Cosmologie Coranique · Espace & Temps
- **Bouton CTA Déployable Haute Fidélité (`QuranSpaceTimeCorrelationCard`)** :
  - Encadré par le dégradé d'Or Métallique 7-stops (`GoldBorderCard`), avec icône céleste (`planet-outline`), chevron interactif, animation fluide (`LayoutAnimation.easeInEaseOut`) et bouton de repli inférieur (`▲ Réduire la cosmologie coranique`).
  - Documente les 5 grandes correspondances célestes et théologiques où le Saint Coran unifie la **direction** ($l'\text{Espace}$ / la Qibla) et le **temps** ($le\text{ Mīqāt}$ / les heures de prière) :
    1. **L'Ombre et le Soleil** : La mesure du temps qui révèle la direction *(Sourate Al-Furqān 25:45-46)* — intégrant en direct le moteur dynamique du *Ta'āmud*.
    2. **Al-Mashriq et Al-Maghrib** : La fusion de l'espace et du temps *(Sourate Al-Baqarah 2:115 & 2:144)*.
    3. **Les Étoiles** : Horloges de la nuit et boussoles de la Qibla *(Sourates An-Nahl 16:16 & Al-An'ām 6:97)*.
    4. **Le Mīqāt et le Shatr** : Les deux coordonnées cosmiques inséparables de la Prière *(Sourates An-Nisā' 4:103 & Al-Baqarah 2:144)*.
    5. **Le Seigneur des deux Levants et des deux Couchants** : Le cycle des saisons et l'angle azimutal *(Sourate Ar-Rahmān 55:17)*.

<a id="features-quran"></a>
### 4. Module Saint Coran Complet (القرآن الكريم)
- **114 sourates complètes intégrées en local** (6 236 versets) dans `assets/quran/surahs/`.
- **Texte arabe Uthmanique pur** conforme aux standards du Complexe du Roi Fahd.
- **Traductions complètes** :
  - Traduction française intégrale du Pr. Muhammad Hamidullah vérifiée verset par verset.
  - Traduction anglaise Sahih International en bascule instantanée.
- **Catalogue de récitateurs de renom** :
  - Mishary Rashid Alafasy (مشاري راشد العفاسي)
  - Abdul Basit Abdul Samad (عبد الباسط عبد الصمد - Murattal & Mujawwad)
  - Mahmoud Khalil Al-Husary (محمود خليل الحصري)
  - Saad Al-Ghamdi (سعد الغامدي)
  - Maher Al-Muaiqly (ماهر المعيقلي)
  - Abu Bakr Al-Shatri (أبو بكر الشاطري)
- **Lecteur audio fluide (`expo-audio`) & Ergonomie Récitée** :
  - **Îlot d'Onglets Flottant Fixe (`QuranTabBar`)** : Barre d'outils suspendue avec fondu dégradé vertical et 5 boutons d'action centrés.
  - **Bouton CTA de Sourate Unifié** : Titre et sélecteur de sourate fusionnés en un CTA unique au contour d'or 7-stops ouvrant la sélection instantanée des 114 sourates.
  - **Modale de Sélection Directe de Verset (`AyahPickerModal`)** : Grille paginée ergonomique pour sauter directement au verset souhaité sans défilement fastidieux, avec marge de sécurité anti-rognage.
  - **Contrôles Audio Avancés & Persistance** : Boutons de saut direct au Début (`⏮`) ou à la Fin (`⏭`) de la sourate, centrage vertical automatique du verset en cours de récitation, mini-lecteur persistant flottant (`QuranMiniPlayer`) et mémorisation instantanée du verset d'écoute.
  - Streaming audio haute fidélité avec lecture continue verset par verset ou sourate entière.
  - Modale de lecture immersive (`QuranModal`) avec surlignage synchronisé du verset en cours d'écoute.

<a id="features-aod"></a>
### 5. Mode AOD / OSD (Always-On Display) · Veilleuse Céleste

<table>
<tr>
<td width="260" align="center" valign="top">
  <img src="assets/screenshots/AOD/aod_1.png" width="220" alt="Mode AOD / OSD · Veilleuse Céleste" style="border-radius: 16px;" />
</td>
<td valign="top">

- **Module natif AOD / OSD (`AlwaysOnDisplayModal`)** : Transforme le smartphone en station de chevet céleste nocturne épurée, adaptée aux écrans AMOLED et OLED.
- **Météo animée Lottie en direct** : Intégration dynamique affichant les conditions atmosphériques et la température avec gestion jour/nuit.
- **Phase lunaire en photographie réelle NASA** : Affichage photo-réaliste de la Lune (`MoonNasaImage`) avec télémétrie en temps réel (âge lunaire et fraction illuminée).
- **Protection anti-burn-in OLED** : Micro-déplacement imperceptible des pixels à intervalle régulier préservant les dalles d'écran.
- **Gestion oculaire & énergie** : 3 modes de luminosité tactile (Normal, Nuit, Eco OLED), bascule d'affichage des secondes et maintien d'écran actif (`expo-keep-awake`).

</td>
</tr>
</table>

<a id="features-compass"></a>
### 6. Boussole Qibla Gyroscopique WGS 84 & Capteurs 9-Axes
- **Fusion Matérielle 9-Axes & Modèle WMM** : Exploite `Sensor.TYPE_ROTATION_VECTOR` (fusion matérielle gyro + accéléromètre + magnétomètre) avec compensation d'orientation de l'écran et déclinaison magnétique WMM mondiale (`GeomagneticField`) alignée sur le Nord Vrai.
- **Filtre Passe-Bas Adaptatif & Zone Morte Anti-Jitter** : Coefficient $\alpha$ dynamique selon la vitesse angulaire ($\alpha = 0.03$ au repos pour une aiguille immobile sans tremblement, jusqu'à $\alpha = 0.65$ en rotation rapide sans temps de traîne ni lag).
- **Détection d'Inclinaison & Guide « Poser à plat »** : Analyse en continu du Pitch et du Roll pour prévenir l'utilisateur en cas d'inclinaison excessive ($> 30^\circ$) et préserver la précision spatiale.
- **Détection des Perturbations Magnétiques** : Surveillance active de l'indice de précision matérielle avec alerte de recalibration en huit (figure-8).
- **Calcul Géodésique Orthodromique** : Cap de grand-cercle calculé en haute précision vers les coordonnées exactes de la Sainte Kaaba ($21.4225241^\circ\text{ N}, 39.8261818^\circ\text{ E}$, élévation $277\text{ m}$) avec distance en temps réel et guidage haptique (`expo-haptics`) lors de l'alignement parfait ($\pm 3^\circ$).
- **Synchronisation Sphère 3D** : Oriente en temps réel la voûte céleste et le regard observateur dans le moteur WebGL Three.js.

<a id="features-ephemeris"></a>
### 7. Éphémérides Célestes & Architecture de Rendu Lunaire NASA (NASA SVS 4310)

Wal-Asr intègre une architecture astrophysique de pointe pour le calcul et le rendu photographique de la Lune, résolvant un problème d'optique céleste souvent ignoré par les applications grand public :

#### Le Défi Astrophysique : L'Inclinaison Intrinsèque des Clichés NASA
- La bibliothèque **NASA Scientific Visualization Studio (SVS 4310)** fournit **236 photographies réelles haute résolution** (`moon.0001.jpg` à `moon.0236.jpg`) capturant la libration et la phase lunaire sur une lunaison synodique de référence (29,5305882 jours).
- **Le piège des modèles analytiques simplistes** : Les modèles conventionnels postulent arbitrairement que le limbe éclairé est perpendiculaire à l'horizontale ($90^\circ$ pour la Lune croissante et $270^\circ$ pour la Lune décroissante). Or, dans la réalité céleste, l'axe polaire de la Lune et son plan orbital sont inclinés d'environ $5.14^\circ$ sur l'écliptique et la Terre présente une obliquité de $23.44^\circ$. Lors de la prise de vue de référence de la NASA, l'inclinaison propre du terminateur dans le cadre de l'image s'écarte de $90^\circ / 270^\circ$ **jusqu'à $\pm 30^\circ$** !
- Appliquer directement l'angle du ciel sur un cliché déjà incliné sans compensation produisait des erreurs angulaires majeures sur l'orientation apparente du croissant.

#### Le Pipeline d'Étalonnage Photométrique (`scripts/measure-moon-frames.py`)
Pour corriger définitivement ce biais, un script de photométrie assisté par ordinateur analyse chacune des 236 images brutes via **Pillow** et **NumPy** :
1. **Extraction Géométrique & Centroïde Discal** : Calcul du barycentre lumineux de la pleine lune pour déterminer les coordonnées du centre $(x_0, y_0)$ et le rayon physique moyen du disque $R$ en pixels.
2. **Seuillage Adaptatif de Luminance & Masque d'Illumination** : Application d'un masque booléen sur la luminance en échelle de gris avec seuil anti-bruit adaptatif ($\text{gray} > 20.0$) à l'intérieur du disque physique ($r \le 1.15 \times R$).
3. **Fraction Éclairée Mesurée ($k_{\text{measured}}$)** : Ratio exact entre la surface illuminée mesurée et la surface totale du disque discal :
   $$k = \frac{\sum \text{pixels éclairés}}{\pi R^2} \in [0.0, 1.0]$$
4. **Direction Réelle du Limbe Éclairé ($\theta_{\text{photo}}$)** : Détection du contour du limbe par gradient directionnel et calcul de l'angle horaire exact (en degrés $[0^\circ, 360^\circ[$, depuis le sommet vertical de la photo dans le sens des aiguilles d'une montre) pointant vers le centre de l'arc illuminé.
5. **Compilation Automatique dans `src/lib/moonFrameData.ts`** :
   - `MOON_FRAME_FRACTION` : Vecteur des 236 fractions réelles mesurées.
   - `MOON_FRAME_WAXING` : Indicateur booléen de phase croissante ($1 \le i \le 118$) vs décroissante ($119 \le i \le 236$).
   - `MOON_FRAME_LIMB_CW` : Vecteur des 236 angles horaires mesurés du limbe.
   - `MOON_FRAME_DATA_SOURCE = 'measured'` validant l'étalonnage physique.

#### Moteur Mathématique Pur (`src/lib/moonFrameMath.ts`)
- **Sélection Minimale par Distance Euclidienne (`pickMoonFrame`)** :
  Recherche de la frame $i \in [1, 236]$ du bon côté du cycle ($\text{waxing} = \text{isWaxing}$) minimisant la distance absolue à la fraction d'illumination théorique cible :
  $$i^* = \arg\min_{i \,|\, \text{waxing}[i] = \text{isWaxing}} \left| \text{fraction}[i] - k_{\text{target}} \right|$$
- **Compensation Différentielle de Rotation (`moonImageRotation`)** :
  Calcul de la rotation horaire relative à appliquer au composant graphique pour que le limbe pointe précisément vers l'angle voulu dans le ciel local ($\theta_{\text{sky}}$) :
  $$\Delta \theta = \text{normalizeSigned180}\left( \theta_{\text{sky}} - \theta_{\text{photo}}[i^*] \right) \in [-180^\circ, +180^\circ[$$

#### Source Unique de Vérité (`src/lib/moonDisplay.ts` · `getMoonView`)
Toute l'application converge vers une fonction unique mémoïsée à la minute :
```typescript
export interface MoonView {
  frameNumber: number;        // Cliché NASA optimal (1..236)
  rotationDeg: number;        // Rotation SVG/CSS exacte [-180°, +180°[fraction: number;           // Fraction éclairée réelle (0..1)
  isWaxing: boolean;          // Phase croissante (true) ou décroissante (false)
  moonPhaseDeg: number;       // Angle de phase astronomique (0..360°, 0° = Nouvelle Lune)
  limbClockAngleDeg: number;  // Direction du limbe dans le ciel depuis le zénith
  parallacticAngleDeg: number;// Angle parallactique local η
  brightLimbAngleDeg: number; // Angle de position du limbe q (Meeus Ch. 48)
  zenithLimbAngleDeg: number; // Angle zénithal χ = q − η (Meeus Ch. 48)
}
```
- **Mécanique Céleste Rigoureuse (Jean Meeus Ch. 48 & `astronomy-engine`)** :
  - Angle du limbe éclairé par rapport au pôle Nord céleste :
    $$\tan q = \frac{\cos \delta_\odot \sin(\alpha_\odot - \alpha_\leftmoon)}{\sin \delta_\odot \cos \delta_\leftmoon - \cos \delta_\odot \sin \delta_\leftmoon \cos(\alpha_\odot - \alpha_\leftmoon)}$$
  - Angle parallactique $\eta$ (angle entre le méridien céleste et le cercle vertical de l'observateur) :
    $$\tan \eta = \frac{\sin H}{\tan \phi \cos \delta_\leftmoon - \sin \delta_\leftmoon \cos H}$$
  - Angle zénithal du limbe : $\chi = q - \eta$.
  - Direction horaire depuis le zénith : $\theta_{\text{sky}} = (360^\circ - \chi) \pmod{360^\circ}$.

#### Déploiement Harmonisé dans Tout l'Écosystème
Cette architecture unique alimente en temps réel :
- **`MoonNasaImage.tsx`** : Composant maître avec gestion des 236 frames, rognage circulaire, lueur de silhouette (*halo*) pour les néoménies et fallback SVG vectoriel `MoonPhaseIcon`.
- **Sphère Céleste 3D (`CelestialSphereCard.tsx` & `CelestialSphereModal.tsx`)** : La texture de la Lune en 3D est projetée avec la photo NASA exacte et orientée selon `rotationDeg`.
- **Bannières Dynamiques (`DynamicBanner.tsx`)** : Clarté nocturne lunaire et texture dans le ciel désertique synchronisées sur `getMoonView`.
- **Carte des Astres Visibles (`VisibleCelestialBodiesCard.tsx`)** : Représentation astronomique de la Lune au-dessus de l'horizon.
- **Mode AOD / Veilleuse Céleste (`AlwaysOnDisplayModal.tsx`)** : Cliché NASA calibré en direct sur le chevet.
- **Widgets Android 4×3 Dashboard & 2×2 Hijri** : Affichage photo-réaliste temps réel.

#### Perspective, Surface Lunaire & Optique Atmosphérique
- **Module Déployable « Perspective & Surface Lunaire » (`MoonDetailView.tsx`)** :
  - Carte CTA déployable bordée du dégradé d'Or 7-stops articulant un parcours didactique rigoureusement numéroté (1, 1.1, 1.2, 2, 2.1, 2.2) :
    - *1. Perspective & Orientation Locale* : Angle de position du limbe ($q$), angle parallactique ($\eta$) et angle zénithal ($\chi = q - \eta$) restituant l'inclinaison apparente exacte des cornes du croissant dans le ciel de l'observateur.
    - *2. Librations Lunaires & Surface Visible* : Calcul des balancements géométriques et physiques en latitude ($b$) et longitude ($l$), dévoilant jusqu'à $59\%$ de la surface lunaire totale depuis la Terre.
    - *3. Métriques Célestes en Temps Réel* : Recalcul à la seconde de la distance Terre-Lune (périgée/apogée), du diamètre angulaire et de l'âge synodique.
- **Module Optique Atmosphérique & Extinction Céleste (`AtmosphericOpticsCard.tsx`)** :
  - **Réfraction Astronomique Standard (G.G. Bennett 1982)** corrigée en temps réel de la pression barométrique et température locales.
  - **Masse d'Air Optique Relative (Kasten & Young 1989)** : Modélisation continue du trajet optique des rayons lumineux du zénith jusqu'à l'horizon rasé.
  - **Extinction Atmosphérique Photométrique (Hardie 1962)** : Atténuation en magnitudes stellaires.
  - **Atmosphère Réelle & Épaisseur Optique des Aérosols (Copernicus CAMS)** : Données réelles d'AOD 550 nm et de poussières désertiques en suspension.

<a id="features-hilal"></a>
### 8. Observatoire du Nouveau Croissant (*Hilal*) & Générateur de Rapports Temps Réel (Exclusivité 29ᵉ Soir)

> **Spécificité liturgique & canonique** : Cette fonctionnalité majeure et sa fenêtre dédiée **ne s'activent dans l'application qu'au 29ᵉ soir de chaque mois hégirien** (la *Nuit du Doute* / *Laylat ash-Shakk* / nuit d'observation légale). Elle demeure masquée les 28 autres jours du cycle pour préserver la pureté et la lisibilité de l'interface, puis se réveille automatiquement à chaque échéance lunaire pour éclairer le verdict du début de mois (Ramadan, Shawwal/Aïd al-Fitr, Dhul Hijja/Aïd al-Adha, etc.).

- **Dynamisme Temps Réel Intégral & Dépendance GPS Mobile** :
  - **Mode Local (Position GPS du smartphone)** :
    - Détection continue des coordonnées géodésiques WGS-84 réelles du terminal, de son altitude, de la ville active et de son fuseau horaire exact.
    - Tous les paramètres d'observation (coucher du Soleil, coucher de la Lune, retard $Lag$, hauteur topocentrique $h$, élongation $ARCL$ et orientation des cornes) sont recalculés à la seconde près pour l'emplacement physique réel du smartphone. Si l'utilisateur voyage (ex. de Dakar à Paris, Casablanca ou Tokyo), le rapport bascule instantanément sur le ciel crépusculaire de la nouvelle position.
  - **Mode Sainte Kaaba (La Mecque)** :
    - Bascule tactile instantanée via le sélecteur d'en-tête vers les coordonnées sacrées de La Mecque ($21.4225^\circ\text{ N}, 39.8262^\circ\text{ E}$, UTC+3) pour confronter immédiatement la visibilité locale aux critères officiels du calendrier **Oumm al-Qura (KACST)**.

- **Algorithme Officiel d'Oumm al-Qura (KACST) & Module Annuel (`SaudiUmmAlQuraCard` & `hijriUmmAlQura.ts`)** :
  - **Base Géodésique Inviolable de La Mecque** : Tous les calculs officiels d'Oumm al-Qura sont ancrés au centre géométrique de la Sainte Kaaba ($\phi = 21^\circ 25' 21''\text{ N}$, $\lambda = 39^\circ 49' 34''\text{ E}$, altitude $277\text{ m}$).
  - **Les Deux Critères Cumulatifs KACST (depuis 1423 H / 2002)** : Au soir du 29ᵉ jour du mois lunaire à La Mecque :
    1. **Conjonction géocentrique antérieure au coucher solaire** :
       $$t_{\text{conjonction}} < t_{\text{sunset}}(\text{Kaaba})$$
    2. **Coucher de la Lune postérieur au coucher du Soleil** (durée de présence positive) :
       $$Lag = t_{\text{moonset}}(\text{Kaaba}) - t_{\text{sunset}}(\text{Kaaba}) > 0\text{ min}$$
  - **Règle de Décision Binaire** :
    - Si les deux critères sont validés $\rightarrow$ le mois compte **29 jours**, le nouveau mois commence dès le lendemain.
    - Si l'un des deux critères fait défaut $\rightarrow$ le mois compte **30 jours complets** (*Ikmāl al-'Iddah* / إكمال العدة ثلاثين يوماً).
  - **Distinction Juridique & Liturgique Officielle** :
    - *8 mois civils* : L'algorithme astronomique KACST fait autorité absolue et régit l'ensemble de la vie civile et administrative saoudienne.
    - *4 mois sacrés et d'adoration* (Chaabane, Ramadan, Chawwal/Aïd et Dhou al-Hijja/Hajj) : La Cour Suprême du Royaume (*Al-Mahkamah al-'Ulyā*) organise une séance officielle de vérification oculaire du croissant (*Taharrī al-Hilāl*) au soir du 29ᵉ jour.
  - **Simulateur Interactif des 12 Mois Hégiriens** : Tableau dynamique déroulant calculant pour chaque mois l'instant précis de la conjonction géocentrique, le coucher du soleil et de la lune à La Mecque, le *Lag* exact en minutes et le verdict astronomique officiel.

- **Chaîne Astrophysique & Modélisation de Pointe (`astronomyPhysics` & `crescentVisibility`)** :
  - **Conjonction géocentrique universelle (Phase 0° / *Al-Mahaq*)** : Calcul à la seconde près de l'instant de naissance physique de la nouvelle Lune.
  - **Détection bidirectionnelle du coucher lunaire** : Recherche adaptative par rapport au coucher du Soleil ($+1.0\text{ j}$ si la Lune est au-dessus de l'horizon, $-1.0\text{ j}$ si elle est en dessous), éliminant tout saut temporel aberrant de 24h lorsque la Lune se couche avant le Soleil.
  - **Retard sur le Soleil ($Lag = T_{\text{moonset}} - T_{\text{sunset}}$)** et **Hauteur topocentrique au crépuscule ($h$)**.
  - **Limite physique absolue d'André Danjon (1932/1936)** : Invalidation immédiate si l'élongation $ARCL < 7.0^\circ$ (rupture physique du croissant provoquée par l'ombre et la rugosité des reliefs et cratères lunaires).
  - **Modèle de visibilité du Dr. Mohammad Odeh (2004) & Critère de Yallop (HMNAO)** : Classification rigoureuse en Zones A (œil nu), B (aide optique), C (optique uniquement) et D (non visible) basée sur l'arc de vision ($ARCV$) et la largeur du croissant ($W$).
  - **Réfraction Atmosphérique Standard (G.G. Bennett 1982)** :
    $$R(h) = \frac{1}{\tan\left(h + \frac{7.31}{h + 4.4}\right)} \times \frac{P}{1010} \times \frac{283}{273 + T} \text{ (minutes d'arc)}$$
  - **Masse d'Air Optique Relative (Kasten & Young 1989)** :
    $$X(h) = \frac{1}{\sin h + 0.50572 \cdot (h + 6.07995)^{-1.6364}}$$
  - **Orientation du limbe et inclinaison des cornes (Jean Meeus Ch. 48 & XEphem `moon.c`)** : Calcul trigonométrique sphérique précis de l'angle du limbe éclairé $q$, de l'angle parallactique local $\eta$ et de l'angle zénithal des cornes $\chi = q - \eta$.
  - **Atmosphère réelle & Extinction optique (Copernicus CAMS & Hardie 1962)** : Intégration en direct de l'épaisseur optique des aérosols (AOD 550 nm), des poussières sahariennes en suspension ($\mu\text{g/m}^3$) et de la visibilité météorologique réelle.

- **Générateur & Partage Natif de Rapports d'Observation (`CrescentReportModal`)** :
  - **Bouton d'en-tête `[]` & Bouton d'action doré pleine largeur** : Déclenche l'ouverture de la modal officielle de rapport encadrée par le dégradé d'Or 7-stops.
  - **Synthèse à 3 niveaux** :
    1. Badge de statut d'observation (*« Observation improbable ce soir »* ou *« Observation possible ce soir »*) et critère canonique officiel.
    2. Grille 2×2 des 4 paramètres clés au Maghrib (Hauteur, Élongation, Retard/Lag, Inclinaison des cornes).
    3. Zone de texte brut du rapport officiel complet, parfaitement indenté et structuré.
  - **Partage natif universel** : Envoi immédiat en un clic vers WhatsApp, Telegram, Email, SMS, réseaux sociaux et comités d'observation de la Lune via le menu de partage natif du système d'exploitation.
  - **Multilinguisme natif (Français, Arabe, Anglais)** : Rapport généré dynamiquement dans la langue active de l'utilisateur, avec calligraphie et terminologie astronomique adaptée.
  - **Rapports d'audit de référence** : Étude astrophysique comparative complète archivée dans [`reports/rapport_comparatif_hilal_dakar_mecque.md`](file:///c:/Users/AI_SSE/wal-asr/reports/rapport_comparatif_hilal_dakar_mecque.md) et [`reports/analyse_visibilite_nouveau_croissant.md`](file:///c:/Users/AI_SSE/wal-asr/reports/analyse_visibilite_nouveau_croissant.md).

<a id="features-weather"></a>
### 9. Météo Ouverte, Satellites en Direct & Animations Lottie
- **Flux satellitaire infrarouge mondial en direct (NOAA / SSEC RealEarth™)** :
  - Intégration de la mosaïque composite infrarouge globale (*Global IR Composite*) issue de la constellation géostationnaire planétaire : **Meteosat-9/10/11** (Afrique, Europe, Moyen-Orient), **GOES-16/18** (Amériques, Atlantique, Pacifique) et **Himawari-9** (Asie, Océanie).
  - Canal infrarouge thermique 10.7 µm permettant de visualiser en continu la masse nuageuse réelle **de jour comme de nuit** sans discontinuité.
  - Projection cartographique cylindrique équirectangulaire superposée sur le planisphère Terre & Terminateur (`XEphemEarthTerminatorCard`) avec positionnement de la ville locale, de la Sainte Kaaba, du point sous-solaire (*subsolar point*) et du point sous-lunaire (*sublunar point*).
- **Modèles météorologiques numériques haute résolution (Open-Meteo)** :
  - Météo en direct et prévisions horaires 24h sans clé d'API, agrégeant les modèles opérationnels de pointe : **ECMWF IFS** (~9 km, Centre Européen), **GFS** (NOAA, ~13 km) et **ICON** (DWD Allemagne).
  - Télémétrie atmosphérique multicouche : nébulosité globale et étagée (basse, moyenne, haute altitude), humidité relative, pression atmosphérique, point de rosée et radiations solaires directes/diffuses.
- **Animations vectorielles Meteocons & Étalonnage Optique (`WeatherLottieIcon`)** :
  - 43 animations vectorielles fluides et légères de la collection **Meteocons** adaptées en continu au cycle jour/nuit.
  - **Compensation optique adaptative (`OPTICAL_SCALE`)** : Rééquilibrage géométrique neutralisant les disparités de marges internes du canevas 128×128 de Meteocons (certaines icônes comme `mostly-clear-day` n'occupant que 73×64 px contre 131×131 px pour `clear-day`), avec des facteurs d'échelle optique dédiés (jusqu'à ×1.35) garantissant une cohérence visuelle parfaite et une taille perçue uniforme sur l'ensemble des 43 conditions météorologiques (cartes, widgets et mode AOD).
- **Marées Océaniques & Harmoniques Gravitationnelles (`tidesService`)** :
  - Modélisation semi-diurne locale des marées (pleine mer / basse mer) corrélée à la position héliocentrique et lunaire.
  - Coefficient de marée dynamique (20 à 120), marées de vives-eaux (*syzygie* / nouvelle lune & pleine lune) et mortes-eaux (*quadrature*), synchronisées avec le calendrier islamique.
  - Intégration sur le widget Dashboard 4×3 avec flèche directionnelle montante/descendante dynamique, coefficient et compte à rebours.
- **Cartes de versets thématiques & Partage** :
  - Rapprochement spirituel entre le temps céleste et les passages coraniques (`CelestialVerseCard`, `WeatherVerseCard`, `VerseOfTheDayCard`) et module de partage d'images haute résolution (`VerseShareModal`).

<a id="features-concordance"></a>
### 10. Concordance Astronomie & Fiqh — Expertise & Rapports Officiels
- **Rapprochement Méthodologique & Canonique (`AstronomyFiqhConcordanceCard.tsx`)** :
  - Pont rigoureux entre les sources sacrées du droit musulman (Coran, Sunnah, consensus des juristes/*Ijmā'*) et la mécanique céleste moderne.
  - Analyse détaillée des 8 grands marqueurs spatio-temporels :
    1. *Fajr Sadiq (Aube véritable)* vs *Fajr Kadhib (Aube fausse / Lumière zodiacale)* — seuils crépusculaires solaires de $15^\circ$ à $18^\circ$ sous l'horizon.
    2. *Shourouq (Lever du Soleil)* : Dépression apparente et réfraction de Bennett 1982 ($h = -0^\circ 50'$).
    3. *Zawal (Zénith & Déclinaison)* : Passage au méridien local et calcul du début de Dhuhr.
    4. *Asr* : Règle de l'ombre de l'objet ($1\times$ pour Shafi'i/Maliki/Hanbali vs $2\times$ pour Hanafi).
    5. *Maghrib (Coucher du Soleil)* : Disparition géométrique complète du disque solaire sous l'horizon topocentrique ($h = -0^\circ 50'$).
    6. *Isha (Disparition du Crépuscule rouge/blanc)* : Angle de dépression sous l'horizon.
    7. *Qibla WGS 84* : Orthodromie sphérique vers la Kaaba et correction géomagnétique mondiale.
    8. *Nouveau Croissant (Hilal)* : Critères astronomiques de conjonction et visibilité oculaire (Danjon, Odeh, Yallop).
- **Générateur & Exportateur de Rapports d'Expertise (`ConcordanceReportModal.tsx`)** :
  - **Génération Native de Documents PDF (`expo-print`)** : Mise en page professionnelle certifiée Wal-Asr, avec en-têtes officiels, calligraphie arabe sacrée, typographie Outfit et métriques astrométriques complètes.
  - **Partage Universel Multilingue (`expo-sharing`)** : Export instantané en PDF ou texte brut vers WhatsApp, Telegram, Email, SMS et comités théologiques d'observation.

<a id="features-settings"></a>
### 11. Paramètres & Vocation Universelle (CTAs Déployables GoldBorder)
L'onglet *À propos* de la modale des paramètres ([SettingsModal.tsx](file:///c:/Users/AI_SSE/wal-asr/src/components/SettingsModal.tsx)) est orchestré autour de 3 grands boutons **CTAs déployables** [GoldBorderCard](file:///c:/Users/AI_SSE/wal-asr/src/components/GoldBorderCard.tsx) fidèles à la charte Wal-Asr (contour or métallisé 1.5px, fond opaque selon le thème clair/sombre, animations fluides `LayoutAnimation` et boutons de repliage dédiés) :
1. ** Vocation & Convergence Universelle** :
   - Méditation du verset d'union de la **Sourate Āli 'Imrān (3:103)** (*Wa'tasimū bi-habli Allāhi jamī'an...*), faisant écho direct au numéro 103 de la **Sourate Al-Asr**.
   - Méditation du verset de la **Sourate Yūnus (10:35)** (*Qul hal min shurakā'ikum man yahdī ilā al-haqq...*).
   - Récitation audio intégrée avec bouton de lecture doré métallisé 7-stops et modales de partage social dédiées ([VerseShareModal.tsx](file:///c:/Users/AI_SSE/wal-asr/src/components/VerseShareModal.tsx)).
   - Bouton inférieur de repli : `▲ Réduire la vocation universelle`.
2. ** Moteurs Scientifiques & Géodésie** :
   - Déploiement interactif des 4 piliers technologiques : Éphémérides astronomiques locales, Horaires islamiques certifiés, Calendrier lunaire Oumm al-Qura KACST, et Qibla sensori-motrice WGS 84.
   - Bouton inférieur de repli : `▲ Réduire les moteurs scientifiques`.
3. ** Cosmologie Coranique · Espace & Temps** :
   - Accès immédiat au traité interactif des 5 corrélations célestes et géodésiques unifiant l'espace et le temps coranique ([QuranSpaceTimeCorrelationCard.tsx](file:///c:/Users/AI_SSE/wal-asr/src/components/QuranSpaceTimeCorrelationCard.tsx)).
   - Bouton inférieur de repli : `▲ Réduire la cosmologie coranique`.

<a id="features-notifications"></a>
### 12. Notifications & Notification Permanente
- Moteur de notification propulsé par **Notifee** (`@notifee/react-native`) avec canaux d'importance maximale (`HIGH_IMPORTANCE`).
- Notification permanente de la prière en cours avec barre de progression temporelle et dégradé métallique du thème actif.
- Gestion d'Adhans complets et pré-écoute interactive scrubbable (`AudioScrubberBar`).

<a id="features-zakat"></a>
### 13. Calculateur Universel de Zakat al-Maal (Or, Argent & Multi-Devises)
Pour honorer le troisième pilier de l'Islam avec précision et rigueur canonique, **Wal-Asr** intègre un calculateur complet de Zakat al-Maal conforme au Fiqh :
- **Cours des Métaux Précieux en Temps Réel** : Connexion automatisée aux bourses internationales des métaux précieux (*Gold-API*) pour récupérer le cours officiel au gramme de l'Or (24k, 22k, 21k, 18k) et de l'Argent pur (999).
- **Calcul Automatique des Seuils de Nisāb** :
  - **Nisāb Or** : Valeur monétaire de 85 grammes d'or pur.
  - **Nisāb Argent** : Valeur monétaire de 595 grammes d'argent pur.
  - *Indicateur d'assujettissement clair* : L'application indique instantanément si votre patrimoine net franchit le seuil canonique après écoulement d'une année lunaire (*Al-Ḥawl*).
- **Prise en Charge Multi-Devises Internationale** : Actualisation des taux de change via *ExchangeRate-API* couvrant les devises majeures (XOF / FCFA, EUR, USD, SAR, AED, MAD, DZD, TND, GBP, CAD, etc.).
- **Comptabilisation Exhaustive des Actifs & Déductions** :
  - Avoirs bancaires, livrets et liquidités en espèces.
  - Or, argent et bijoux d'investissement / thésaurisation.
  - Marchandises et stocks commerciaux destinés à la vente.
  - Actions, obligations, investissements et créances certaines recouvrables.
  - Déduction des dettes échues et obligations à court terme.
- **Fonctionnement 100% Hors-Ligne & Ajustement Manuel** : Mise en cache locale des derniers cours connus et possibilité de forcer manuellement le prix au gramme et le taux de change sans aucune connexion Internet.

<a id="features-studies"></a>
### 14. Études Doctrinales & Recherches Astronomiques
L'équipe du projet Wal-Asr met à la disposition de la communauté ses études de recherche approfondies en gnomonique et jurisprudence comparée, téléchargeables au format Word (`.docx`) et PDF (`.pdf`) :

| N° | Titre de l'Étude | Thèmes Abordés | Formats Disponibles |
| :-: | :--- | :--- | :-: |
| **1** | **La Détermination du Début Véritable de l'’Asr (صلاة العَصْر)** | Hadīth de Gabriel, règle gnomonique relative $S_0 + 1H$, analyse doctrinale comparative (Mithl vs Mithlayn, école Ḥanafite, Imam At-Taḥāwī, temps d'élection Mālikite jusqu'au jaunissement *Iṣfirār*). | [![DOCX](https://img.shields.io/badge/DOCX-Télécharger-00798E?style=flat-square)](https://github.com/Jamarwan/wal-asr/releases/latest/download/Certitude_Debut_Veritable_Asr.docx) [![PDF](https://img.shields.io/badge/PDF-Consulter-0F4D44?style=flat-square)](https://github.com/Jamarwan/wal-asr/releases/latest/download/Certitude_Debut_Veritable_Asr.pdf) |
| **2** | **La Prosternation des Ombres à l'Après-Midi (Al-Âsâl)** | Sourate Ar-Ra'd (13:15), cosmologie coranique des ombres, analyse lexicographique d'Al-Âsâl (*Lisān al-'Arab*), distinction entre *Az-Zill* et *Al-Fay'*, et convergence temporelle avec l'’Asr. | [![DOCX](https://img.shields.io/badge/DOCX-Télécharger-00798E?style=flat-square)](https://github.com/Jamarwan/wal-asr/releases/latest/download/Prosternation_Des_Ombres_Asal_Et_Asr.docx) [![PDF](https://img.shields.io/badge/PDF-Consulter-0F4D44?style=flat-square)](https://github.com/Jamarwan/wal-asr/releases/latest/download/Prosternation_Des_Ombres_Asal_Et_Asr.pdf) |
| **3** | **Guide Jurisprudentiel des Temps Limites des Prières** | Définitions du Fiqh (Ikhtiyār, Idṭirār, Qaḍā'), repères astronomiques célestes, calcul haute précision du milieu de la nuit légale (*Niṣf al-Layl*) et du dernier tiers (*Thuluth al-Layl*), règles de la Rak'ah attrapée. | [![DOCX](https://img.shields.io/badge/DOCX-Télécharger-00798E?style=flat-square)](https://github.com/Jamarwan/wal-asr/releases/latest/download/Temps_Maximums_Des_Prieres.docx) [![PDF](https://img.shields.io/badge/PDF-Consulter-0F4D44?style=flat-square)](https://github.com/Jamarwan/wal-asr/releases/latest/download/Temps_Maximums_Des_Prieres.pdf) |

---

<a id="widgets"></a>
## Les 8 Widgets Android Natifs

Wal-Asr intègre **8 widgets écran d'accueil natifs** haute précision, entièrement personnalisables et adaptables aux thèmes Sombre et Clair. Ils arborent la bordure signature d'Or Métallique 7-stops, la typographie officielle **Outfit** et la calligraphie sacrée **KFGQPC Uthmanic Hafs** :

<div align="center">

| Dashboard Intégral (4×4) | Suite Multi-Widgets (5 en 1) | Dashboard Céleste (4×4) | Dashboard Météo (4×2) |
| :---: | :---: | :---: | :---: |
| <img src="assets/screenshots/widgets/w_fr/sc_1_1.png" width="220" alt="Dashboard Intégral 4x4" /> | <img src="assets/screenshots/widgets/w_fr/sc_1_2.png" width="220" alt="Suite Multi-Widgets 4x2, 4x1, 2x2" /> | <img src="assets/screenshots/widgets/w_fr/sc_1_3.png" width="220" alt="Dashboard Céleste 4x4" /> | <img src="assets/screenshots/widgets/w_fr/sc_1_4.png" width="220" alt="Dashboard Météo 4x2" /> |

</div>

<br>

### Catalogue des 8 Widgets

| # | Nom du Widget | Classe Provider Kotlin | Format | Présence sur Capture | Description & Spécificités |
| :-: | :--- | :--- | :---: | :---: | :--- |
| **1** | **Dashboard Intégral (Vue Totale & Marées)** | `PrayerWidgetDashboardProvider` | `4×4` | [Capture 1](assets/screenshots/widgets/w_fr/sc_1_1.png) | Station panoramique complète : En-tête Ville & double date (grégorienne/hégirienne), bannière céleste animée en direct (soleil, dunes, minaret), 8 pastilles atmosphériques, prochaine prière avec barre de progression dynamique, grille complète des 6 prières (Fajr, Chourouq, Dhouhr, Asr, Maghrib, Icha), éphéméride des 4 phases lunaires (Premier quartier, Pleine lune, Dernier quartier, Nouvelle lune) avec illumination %, et prédiction des marées océaniques (flèche flux/reflux, heure, compte à rebours et coefficient). |
| **2** | **Grille des 5 Prières (+ Chourouq)** | `PrayerWidgetProvider` | `4×2` | [Capture 2](assets/screenshots/widgets/w_fr/sc_1_2.png) *(Haut)* | Référence ergonomique quotidienne : Badges Ville et Date, capsule héro de la prochaine prière avec compte à rebours, et tableau horizontal des 6 colonnes de prière avec mise en avant Bleu Pétrole / Or de la prière active. |
| **3** | **Bandeau Prochaine Prière** | `PrayerWidgetHijriProvider` | `4×1` | [Capture 2](assets/screenshots/widgets/w_fr/sc_1_2.png) *(2ᵉ rang)* | Bandeau ultra-fin pour tête d'écran : Astre solaire couchant, nom bilingue de la prière (*Maghrib / المغرب*), pilule interactive centrale avec compte à rebours (*dans 1 h 38 min*), et heure canonique d'entrée (*18:48*), sans cloche invasive. |
| **4** | **Verset du Jour Spirituel** | `PrayerWidgetVerseProvider` | `4×2` | [Capture 2](assets/screenshots/widgets/w_fr/sc_1_2.png) *(3ᵉ rang)* | Méditation coranique quotidienne : Badge d'en-tête thématique (*معية الله / Verset du jour*), calligraphie sacrée KFGQPC Hafs avec numérotation ornée, référence de sourate bilingue (*16:128 · سورة النحل*), et 4 boutons d'action (traduction FR, lecture audio, Mushaf, partage). |
| **5** | **Prochaine Prière Compacte** | `PrayerWidgetSmallProvider` | `2×2` | [Capture 2](assets/screenshots/widgets/w_fr/sc_1_2.png) *(Bas gauche)* | Tuile carrée épurée : Ville (*Dakar*), nom de la prière imminente, heure géante Outfit bold (*18:48*), capsule dynamique de compte à rebours (*dans 1 h 38 min*), et date hégirienne Umm Al-Qura. |
| **6** | **Éphéméride Lunaire Carrée** | `PrayerWidgetHijriSquareProvider` | `2×2` | [Capture 2](assets/screenshots/widgets/w_fr/sc_1_2.png) *(Bas droite)* | Calendrier lunaire et hégirien islamique : En-tête or avec croissant de lune (*LUNAIRE / HÉGIRIEN*), grand chiffre doré du jour islamique (*7*), nom du jour en arabe translittéré (*Al-Ahad*), et mois hégirien (*Joumada al-Oula 1448*). |
| **7** | **Dashboard Céleste & Prières** | `PrayerWidgetCelestialProvider` | `4×4` | [Capture 3](assets/screenshots/widgets/w_fr/sc_1_3.png) | Voûte céleste dynamique de plein jour ou crépuscule : Course du Soleil et de la Lune sur arc géodésique, minaret et dunes d'or, météo en direct avec 8 pastilles atmosphériques, prochaine prière avec barre de progression temporelle, et grille complète des 6 prières quotidiennes. |
| **8** | **Dashboard Météo & Prières** | `PrayerWidgetFullProvider` | `4×2` | [Capture 4](assets/screenshots/widgets/w_fr/sc_1_4.png) | Station météo épurée et prières : Double date, température et condition en direct (*30° Ensoleillé, ressenti 34°*), météo Lottie étalonnée avec compensation optique, 8 pastilles atmosphériques, et carte épurée de la prochaine prière avec barre de progression. |

---

<a id="design-system"></a>
## Charte Graphique & Design System

L'application s'appuie sur une identité visuelle signature alliant spiritualité, contraste noble et pureté :

<a id="design-colors"></a>
### Les 4 Piliers Chromatiques Inviolables

| Nom | Valeur HEX | Rôle dans l'application |
| :--- | :--- | :--- |
| **Crème Wal-Asr** | `#F2E7D2` | **Calligraphie arabe**, textes principaux en mode sombre, titres de cartes et chiffres sacrés. |
| **Émeraude Nuit** | `#0F4D44` | **Signature Mode Sombre** : Fond de verset récité, boutons d'action, capsules, badges de sourate. |
| **Bleu Pétrole** | `#00798E` | **Signature Mode Clair** : Fond de verset récité, boutons d'action, accents diurnes. |
| **Or Métallique** | `WALASR_GOLD_PALETTE` | **Dégradé 7-stops métallisé** : Encadrement officiel de toutes les grandes cartes (`GoldBorderCard`). |

<a id="design-gold"></a>
### Dégradé d'Or 7-Stops (`GoldBorderCard`)
Toutes les cartes majeures utilisent un dégradé métallique extrait du logo officiel, évitant toute teinte d'or plate :
```
#835e24 (0.00) ➔ #b18336 (0.16) ➔ #cfae68 (0.34) ➔ #f8e8ac (0.51) ➔ #d4b672 (0.69) ➔ #bb8b39 (0.84) ➔ #835e24 (1.00)
```

<a id="design-themes"></a>
### Variantes Thématiques d'Or
- **Or 24K Céleste** (`gold_24k` / `celeste`) : Éclat jaune or classique et Bleu Pétrole.
- **Bordeaux Impérial** (`bordeaux`) : Nuances profondes rubis et bordeaux noble.
- **Café Précieux** (`cafe`) : Tonalités chaleureuses café et terre d'Orient.

---

<a id="architecture"></a>
## Architecture du Projet

```text
wal-asr/
├── android/                         # Configuration et code natif Android
│   └── app/src/main/
│       ├── java/.../widget/         # Providers et gestionnaires des 8 widgets Android
│       │   ├── PrayerWidgetProvider.kt
│       │   ├── PrayerWidgetCelestialProvider.kt
│       │   └── ...
│       └── res/                     # Layouts XML des 8 widgets, drawables et mipmaps
├── assets/                          # Ressources statiques de l'application
│   ├── 01_walasr.png / .svg         # Visuels maîtres haute résolution
│   ├── adaptive-icon.png            # Icône adaptative Android
│   ├── walasr_splash.png            # Visuel de démarrage
│   ├── adhan_fajr/ & regular/       # Enregistrements audio complets des Adhans
│   ├── banners/                     # Bannières célestes désertiques (jour / crépuscule / nuit)
│   ├── fonts/                       # Polices Outfit et KFGQPC Uthmanic Hafs
│   ├── logos/                       # Logos officiels (Crème, Pétrole, Or 24K)
│   ├── quran/surahs/                # 114 fichiers JSON du Coran (Arabe, FR, EN)
│   ├── walasr_branding/             # Sources SVG maîtresses et déclinaisons d'icônes
│   └── weather-lottie/              # 43 animations vectorielles Meteocons
├── scripts/                         # Outils de build, thème, audit et maintenance
│   ├── audit/                       # Suite d'audit astrophysique (run-astronomy-audit.ts)
│   ├── measure-moon-frames.py       # Mesure photométrique des 236 frames NASA (Pillow & NumPy)
│   ├── check-moon-orientation.ts    # Validation mathématique de l'orientation du limbe lunaire
│   ├── build-and-deploy-apk.ps1     # Pipeline de compilation Release & déploiement ADB
│   ├── theme-studio.mjs             # Theme Studio CLI pour inspecter et tester les palettes
│   ├── generate-widget-previews.mjs # Générateur des 8 rendus de widgets (SVG & PNG)
│   ├── optimize-adhans.mjs          # Compression et calibrage audio des Adhans
│   └── verify-quran.mjs             # Vérification d'intégrité des 114 sourates
├── src/                             # Code source TypeScript
│   ├── assets/                      # Exports vectoriels inlinés et textures lunaires
│   │   ├── moonPhases/              # 236 photographies réelles NASA SVS 4310 (.jpg)
│   │   ├── walasrSvg.ts             # Emblèmes officiels inlinés
│   │   └── walasrLogoSvg.ts         # Déclinaisons de logos
│   ├── components/                  # Composants visuels React Native
│   │   ├── quran/                   # Lecteur, AyahPickerModal, îlot d'onglets et récitateurs
│   │   ├── compass/                 # Boussole Qibla gyroscopique 9-axes
│   │   ├── SaudiUmmAlQuraCard.tsx   # Algorithme officiel d'Oumm al-Qura KACST (La Mecque)
│   │   ├── AstronomyFiqhConcordanceCard.tsx # Rapprochement Fiqh & Astronomie (8 marqueurs)
│   │   ├── ConcordanceReportModal.tsx # Générateur officiel de rapports de concordance (Export PDF & Texte)
│   │   ├── CelestialSphereCard.tsx  # Dôme céleste topocentrique 3D interactif (Three.js)
│   │   ├── CelestialSphereModal.tsx # Modale immersive plein écran du dôme céleste
│   │   ├── CesiumGlobeCard.tsx      # Globe terrestre 3D plein écran & rotation tactile libre
│   │   ├── CesiumCosmicGlobeModal.tsx # Exploration 360° du Globe terrestre 60fps en plein écran
│   │   ├── ZumarVerseCard.tsx       # Verset de l'Enroulement Cosmique (Az-Zumar 39:5)
│   │   ├── VisibleCelestialBodiesCard.tsx # Carte du ciel et astres visibles au-dessus de l'horizon
│   │   ├── JplHorizonsSolarCard.tsx # Éphémérides Solaires NASA JPL Horizons (Modèle DE440)
│   │   ├── AtmosphericOpticsCard.tsx# Optique atmosphérique (Bennett 1982, Kasten-Young, extinction)
│   │   ├── TaamudSunQiblaCard.tsx   # Observatoire solaire du Ta'āmud (Moteur dynamique & SVG)
│   │   ├── TaamudEphemerisHistoryCard.tsx # Éphémérides comparatives du Ta'āmud 2024–2035 (Scrollbar)
│   │   ├── CrescentReportModal.tsx  # Générateur & partage officiel de rapports d'observation Hilal
│   │   ├── QuranSpaceTimeCorrelationCard.tsx # Cosmologie Coranique Espace & Temps (CTA Déployable GoldBorder)
│   │   ├── AlwaysOnDisplayModal.tsx # Mode AOD / Veilleuse céleste (Météo Lottie & Lune NASA)
│   │   ├── DynamicBanner.tsx        # Bannières dynamiques du désert (jour/nuit/lune)
│   │   ├── GoldBorderCard.tsx       # Composant de contour métallisé 7-stops officiel
│   │   ├── PrayerHeroCard.tsx       # Carte principale de la prière imminente
│   │   ├── PrayerTimesList.tsx      # Grille des 5 prières quotidiennes
│   │   ├── WeatherCard.tsx          # Météo 24h avec animations Lottie
│   │   ├── WeatherLottieIcon.tsx    # Icône météo Lottie dynamique Meteocons & échelle optique
│   │   ├── MoonNasaImage.tsx        # Rendu photographique réel NASA SVS 4310 unifié
│   │   ├── MoonPhaseIcon.tsx        # Tracé géométrique vectoriel du terminateur
│   │   ├── MoonCard.tsx / MoonDetailView.tsx # Phases, librations et perspective lunaire (CTA Déployable)
│   │   ├── SunDetailView.tsx        # Trajectoire solaire, télémétrie DSCOVR L1 et observatoire
│   │   ├── XEphemEarthTerminatorCard.tsx # Planisphère Terre & Terminateur (Satellites IR NOAA/SSEC)
│   │   ├── VerseShareModal.tsx      # Partage esthétique de cartes de versets (export image)
│   │   └── SettingsModal.tsx        # Modalité des paramètres complets (3 CTAs Déployables GoldBorder)
│   ├── lib/                         # Moteurs de calcul et services
│   │   ├── moonDisplay.ts           # Source unique de vérité pour l'affichage lunaire (getMoonView)
│   │   ├── moonFrameData.ts         # Données mesurées des 236 photographies NASA
│   │   ├── moonFrameMath.ts         # Moteur mathématique pur (pickMoonFrame, moonImageRotation)
│   │   ├── moonFrameMap.ts          # Table de chargement des 236 images NASA
│   │   ├── astronomyPhysics.ts      # Physique céleste, Bennett 1982, Kasten-Young 1989, Meeus
│   │   ├── crescentVisibility.ts    # Modèles de visibilité du Hilal (Odeh, Yallop, Danjon)
│   │   ├── hijriUmmAlQura.ts        # Algorithme officiel KACST d'Oumm al-Qura & simulateur 12 mois
│   │   ├── hijriSyncService.ts      # Vérification et synchronisation officielle du calendrier
│   │   ├── celestialSphereHtml.ts   # Moteur WebGL Three.js de la Sphère Céleste 3D
│   │   ├── celestialSphereService.ts# Éphémérides topocentriques pour le dôme 3D
│   │   ├── earthGlobeHtml.ts        # Moteur WebGL CesiumJS & empilement NASA GIBS / VIIRS / MODIS
│   │   ├── jplHorizonsSolarService.ts # Client et calculs d'éphémérides JPL DE440
│   │   ├── nasaSolarService.ts      # Imagerie SDO (HMI/AIA) & DSCOVR L1 (EPIC)
│   │   ├── adhan/                   # Calculs astronomiques des prières (local)
│   │   ├── taamudService.ts         # Calculs géodésiques du Ta'āmud & formulations temporelles dynamiques
│   │   ├── tidesService.ts          # Marées océaniques, harmoniques gravitationnelles et coefficients
│   │   ├── ephemeris.ts             # Service unifié d'éphémérides célestes et solaires
│   │   ├── skyBodies.ts             # Catalogue et modélisation des corps célestes et planètes
│   │   ├── skyPath.ts               # Générateur de polylignes SVG célestes et orientation lunaire zénithale
│   │   ├── astronomyMetrics.ts      # Éphémérides et mécanique céleste
│   │   ├── audioService.ts          # Moteur de lecture audio
│   │   ├── prayerService.ts         # Orchestration des horaires
│   │   ├── settingsService.ts       # Sauvegarde et persistance des réglages
│   │   └── weatherService.ts        # Client Open-Meteo & couches atmosphériques
│   ├── notifications/               # Service Notifee et notification permanente
│   ├── quran/                       # Modèles, streaming et chargeurs du Coran
│   ├── theme/                       # Design tokens (colors.ts) et ThemeContext
│   └── widget/                      # Synchronisation instantanée des 8 widgets
├── App.tsx                          # Composant racine, cycle de vie et état global
├── app.json                         # Configuration Expo SDK 55
├── package.json                     # Dépendances et scripts de développement
└── tsconfig.json                    # Configuration stricte TypeScript
```

---

<a id="stack"></a>
## Stack Technique

| Domaine | Technologies |
| :--- | :--- |
| **Plateforme** | [React Native 0.83](https://reactnative.dev/) avec [Expo SDK 55](https://expo.dev/) (Nouvelle Architecture Fabric) |
| **Langage** | [TypeScript 5.3](https://www.typescriptlang.org/) (Typage strict `noImplicitAny`) |
| **Moteurs Célestes & 3D** | WebGL / CesiumJS (Globe 3D photoréaliste 60fps & terminateur dynamique), Three.js (Sphère céleste 3D topocentrique), `react-native-webview`, `adhan-js` (calculs locaux), `astronomy-engine` (éphémérides), NASA SVS 4310 & `geomagnetism` (WGS 84) |
| **Imagerie Satellitaire** | **NASA GIBS** (VIIRS Suomi-NPP, NOAA-20, MODIS Terra, Blue Marble WMS), **NOAA / SSEC RealEarth™** (Constellation Meteosat, GOES-16/18, Himawari-9, Infrarouge thermique 10.7 µm) |
| **Météorologie & NWP** | **Open-Meteo** (Modèles haute résolution ECMWF IFS ~9 km, GFS NOAA ~13 km, DWD ICON) |
| **Notifications** | [@notifee/react-native](https://notifee.app/) (Haute priorité & notification continue avec barre de progression) |
| **Audio** | `expo-audio` (Streaming et lecture continue des récitations coraniques et Adhans) |
| **Capteurs & Écran** | `expo-sensors` (Magnétomètre, accéléromètre, boussole 9-axes), `expo-location`, `expo-haptics`, `expo-keep-awake` |
| **Graphismes, Impression & Partage** | `react-native-svg`, `lottie-react-native` (Meteocons), `expo-print` (Génération PDF certifiée des rapports Fiqh), `react-native-view-shot` & `expo-sharing` |
| **Typographie** | `@expo-google-fonts/outfit` & calligraphie arabe sacrée `KFGQPC Uthmanic Hafs` |
| **Persistance** | `@react-native-async-storage/async-storage` |

---

<a id="scripts"></a>
## Scripts et Outils

Le projet dispose d'une suite complète de scripts automatisés pour le développement, la compilation et la maintenance :

```bash
# Lancer le serveur de développement Metro
npm start

# Compiler et lancer en mode Debug sur appareil Android
npm run android

# Compiler et lancer sur simulateur iOS
npm run ios

# Vérifier la rigueur du typage TypeScript dans tout le projet
npm run typecheck

# Compiler l'APK Release optimisé et l'installer directement sur l'appareil connecté via ADB
npm run build:apk

# Compiler l'APK Release sans vider les caches (déploiement ultra-rapide)
npm run build:apk:noclean

# Compiler l'APK Release vers builds/walasr.apk sans installation ADB
npm run build:apk:noinstall

# Exécuter l'audit astrophysique et géodésique complet
npm run audit:astronomy

# Générer le rapport officiel d'audit astronomique (astronomical_audit_report.md)
npm run audit:astronomy:report

# Synchroniser l'ensemble des formats d'icônes et SVG (Android + iOS + Expo + Web)
npm run sync:icons

# Générer les aperçus visuels des 8 widgets Android (Clair & Sombre)
npm run widgets:previews

# Lancer le Theme Studio interactif CLI (palettes Dark/Light, Or 24K, Bordeaux, etc.)
node scripts/theme-studio.mjs

# Mesurer et étalonner photométriquement les 236 photographies réelles NASA SVS 4310
python scripts/measure-moon-frames.py

# Vérifier l'intégrité des 114 sourates et 6 236 versets du Coran
npm run verify:quran
```

---

<a id="telechargements"></a>
## Téléchargements & Disponibilité Stores

L'application **Wal-Asr** est disponible en téléchargement direct d'APK et en cours de déploiement sur les plateformes officielles :

<div align="center">

| Plateforme | Canal d'accès | Statut & Téléchargement |
| :--- | :--- | :--- |
| <img src="assets/badges/github.png" height="38" alt="GitHub Releases" /> | **GitHub Releases** *(Recommandé)* | [![Direct APK](https://img.shields.io/badge/Télécharger-walasr.apk-0F4D44?style=flat-square&logo=android)](https://github.com/Jamarwan/wal-asr/releases/latest/download/walasr.apk) |
| <img src="assets/badges/obtainium.png" height="38" alt="Obtainium" /> | **Obtainium** *(Mises à jour directes)* | [![Obtainium Install](https://img.shields.io/badge/Installer_via-Obtainium-00798E?style=flat-square)](https://apps.obtainium.imranr.dev/redirect?r=obtainium://app/%7B%22id%22%3A%22com.walasr.app%22%2C%22url%22%3A%22https%3A%2F%2Fgithub.com%2FJamarwan%2Fwal-asr%22%2C%22author%22%3A%22Jamarwan%22%2C%22name%22%3A%22Wal-Asr%22%7D) |
| <img src="assets/badges/fdroid.png" height="38" alt="F-Droid" /> | **F-Droid** *(Dépôt libre & éthique)* | [![F-Droid](https://img.shields.io/badge/F--Droid-En_cours_de_soumission-D8B168?style=flat-square)](https://github.com/Jamarwan/wal-asr/releases) |
| <img src="assets/badges/googleplay.png" height="38" alt="Google Play" /> | **Google Play Store** | [![Google Play](https://img.shields.io/badge/Google_Play-Bientôt_disponible-gray?style=flat-square&logo=googleplay)](https://github.com/Jamarwan/wal-asr/releases) |
| <img src="assets/badges/appstore.png" height="38" alt="App Store" /> | **Apple App Store** | [![App Store](https://img.shields.io/badge/App_Store-Bientôt_disponible-gray?style=flat-square&logo=apple)](https://github.com/Jamarwan/wal-asr/releases) |

</div>

<br>

### Études Doctrinales & Recherches Astronomiques à Télécharger

Les trois études de référence sur les horaires de prière et la gnomonique coranique sont directement téléchargeables depuis les **GitHub Releases** :

<div align="center">

| Étude Doctrinale | Format Word (.docx) | Format PDF (.pdf) |
| :--- | :---: | :---: |
| **La Détermination du Début Véritable de l'’Asr** | [![DOCX](https://img.shields.io/badge/DOCX-Télécharger-00798E?style=flat-square)](https://github.com/Jamarwan/wal-asr/releases/latest/download/Certitude_Debut_Veritable_Asr.docx) | [![PDF](https://img.shields.io/badge/PDF-Consulter-0F4D44?style=flat-square)](https://github.com/Jamarwan/wal-asr/releases/latest/download/Certitude_Debut_Veritable_Asr.pdf) |
| **La Prosternation des Ombres à l'Après-Midi (Al-Âsâl)** | [![DOCX](https://img.shields.io/badge/DOCX-Télécharger-00798E?style=flat-square)](https://github.com/Jamarwan/wal-asr/releases/latest/download/Prosternation_Des_Ombres_Asal_Et_Asr.docx) | [![PDF](https://img.shields.io/badge/PDF-Consulter-0F4D44?style=flat-square)](https://github.com/Jamarwan/wal-asr/releases/latest/download/Prosternation_Des_Ombres_Asal_Et_Asr.pdf) |
| **Guide Jurisprudentiel des Temps Limites des Prières** | [![DOCX](https://img.shields.io/badge/DOCX-Télécharger-00798E?style=flat-square)](https://github.com/Jamarwan/wal-asr/releases/latest/download/Temps_Maximums_Des_Prieres.docx) | [![PDF](https://img.shields.io/badge/PDF-Consulter-0F4D44?style=flat-square)](https://github.com/Jamarwan/wal-asr/releases/latest/download/Temps_Maximums_Des_Prieres.pdf) |

</div>

> [!TIP]
> **Mises à jour automatiques sur Android sans Play Store :** Utilisez **[Obtainium](https://github.com/ImranR98/Obtainium)** ! Il surveille directement le dépôt officiel GitHub de Wal-Asr et vous notifie de chaque mise à jour dès sa sortie.

---

<a id="installation"></a>
## Installation & Prise en Main

1. **Cloner le projet** :
   ```bash
   git clone https://github.com/Jamarwan/wal-asr.git
   cd wal-asr
   ```

2. **Installer les dépendances** :
   ```bash
   npm install
   ```

3. **Vérifier l'intégrité du code** :
   ```bash
   npm run typecheck
   npm run verify:quran
   ```

4. **Lancer l'application** :
   ```bash
   # Sur Android (Appareil connecté ou émulateur)
   npm run android

   # Ou directement compiler l'APK Release
   npm run build:apk
   ```

---

<a id="code-de-conduite"></a>
## Code de Conduite

Le projet Wal-Asr applique une charte d'excellence éthique et scientifique inspirée de la Sourate Al-Asr (103) et des standards ouverts du logiciel libre. Tous les contributeurs sont invités à consulter et respecter notre [**Code de Conduite**](CODE_OF_CONDUCT.md) ([English](docs/community/CODE_OF_CONDUCT.en.md) • [العربية](docs/community/CODE_OF_CONDUCT.ar.md)).

---

<a id="license"></a>
## Licence

### Code source
Le code source de l'application **Wal-Asr** est distribué sous licence libre **GNU General Public License v3.0 (GPL-3.0)** (Copyleft fort). Vous êtes libre d'étudier, d'auditer, d'exécuter et d'améliorer le code, à la condition stricte que tout travail dérivé ou redistribué demeure sous la même licence libre GPL-3.0.

### Marques et Identité Visuelle (Droits Réservés)
Le nom **« Wal-Asr » (العَصْر)**, le logo officiel, l'icône de l'application, la charte graphique et l'ensemble des créations artistiques vectorielles (notamment les dossiers `assets/walasr_branding/`, `src/assets/`, les bannières célestes et designs liturgiques) sont la propriété intellectuelle exclusive de leur(s) auteur(s). **Ils sont expressément exclus de la licence libre GPL-3.0.** Toute utilisation, redistribution ou modification de la marque, du nom, de l'icône ou du logo sans autorisation écrite préalable est formellement interdite.

Pour plus de détails, consultez le fichier [LICENSE.md](LICENSE.md) ([English](docs/community/LICENSE.en.md) • [العربية](docs/community/LICENSE.ar.md)).

