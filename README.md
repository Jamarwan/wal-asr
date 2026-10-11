# Wal-Asr (وَالْعَصْرِ)

<div align="center">

![Wal-Asr Badge](https://img.shields.io/badge/Wal--Asr-%D9%88%D9%8E%D8%A7%D9%84%D8%B9%D9%8E%D8%B5%D9%92%D8%B1%D9%90-0F4D44?style=for-the-badge)
[![React Native](https://img.shields.io/badge/React_Native-0.83-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo_SDK-55-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-0F4D44.svg?style=for-the-badge)](LICENSE)

**Observatoire céleste, Détection du Hilal & Rapports d'observation en temps réel, Horaires de prière islamiques de très haute précision, Saint Coran avec récitation audio, 8 Widgets Android, Cosmologie coranique et Alignement solaire de la Qibla (*Ta'āmud*).**

[Fonctionnalités](#-fonctionnalités-majeures) • [Observatoire Hilal & Rapports](#-8-observatoire-du-nouveau-croissant-hilal--générateur-de-rapports-temps-réel-exclusivité-29ᵉ-soir) • [Coran & Cosmologie](#-module-saint-coran--cosmologie) • [8 Widgets Android](#-les-8-widgets-android-natifs) • [Design System](#-charte-graphique--design-system) • [Architecture](#-architecture-du-projet) • [Scripts & Outils](#-scripts-et-outils)

</div>

---

## 📖 À propos

> **بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ**  
>  
> **وَٱعْتَصِمُوا۟ بِحَبْلِ ٱللَّهِ جَمِيعًۭا وَلَا تَفَرَّقُوا۟ ۚ وَٱذْكُرُوا۟ نِعْمَتَ ٱللَّهِ عَلَيْكُمْ إِذْ كُنتُمْ أَعْدَآءًۭ فَأَلَّفَ بَيْنَ قُلُوبِكُمْ فَأَصْبَحْتُم بِنِعْمَتِهِۦٓ إِخْوَٰنًۭا وَكُنتُمْ عَلَىٰ شَفَا حُفْرَةٍۢ مِّنَ ٱلنَّارِ فَأَنقَذَكُم مِّنْهَا ۗ كَذَٰلِكَ يُبَيِّنُ ٱللَّهُ لَكُمْ ءَايَٰتِهِۦ لَعَلَّكُمْ تَهْتَدُونَ ﴿١٠٣﴾**  
>  
> *« Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux »*  
> *« Et cramponnez-vous tous ensemble au «Habl» (câble) d'Allah et ne soyez pas divisés ; et rappelez-vous le bienfait d'Allah sur vous : lorsque vous étiez ennemis, c'est Lui qui réconcilia vos cœurs. Puis, par Son bienfait, vous êtes devenus frères. Et alors que vous étiez au bord d'un abîme de Feu, c'est Lui qui vous en a sauvés. Ainsi Allah vous montre Ses signes afin que vous soyez bien guidés. »*  
> — **Sourate Āli 'Imrān (3:103)**

### ✨ Une résonance symbolique forte
Ce commandement divin à l'union sacrée porte le **numéro 103**, faisant écho direct au numéro de la **Sourate 103 (*Al-Asr*)** !

Ce verset illustre parfaitement la vocation de **Wal-Asr** : rassembler les croyants dans l'unité de l'adoration en mettant la plus haute exactitude scientifique au service de la ponctualité des prières et de la méditation du Saint Coran.  
Si la Sainte Kaaba scelle déjà l'unité spatiale des fidèles par la Qibla, Wal-Asr œuvre pour leur convergence temporelle : pallier tout décalage et surmonter toute division afin d'harmoniser la communauté sous l'égide d'un seul et même calendrier lunaire hégirien, au diapason de la Mère des Cités (*Umm al-Qurā*).

Conçue dans un esprit d'autonomie et de pureté, l'application fonctionne de manière **100% autonome et hors-ligne** pour tous ses calculs de prières, d'éphémérides et de géodésie céleste, **sans publicité, sans tracking invasif et sans clé d'API payante**.

---

## ✨ Fonctionnalités Majeures

### 🕌 1. Horaires de Prière & Précision Astronomique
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

### ☀️ 2. Observatoire Solaire & Terre Spatiale (NASA SDO, DSCOVR & Globe 3D Temps Réel) · Alignement Qibla (*Ta'āmud*)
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
  - **Double Intégration Visuelle (Carte intégrée & Plein écran)** :
    - *Carte compacte intégrée* : Liseré métallisé 7-stops `GoldBorderCard`, s'intégrant harmonieusement dans le flux de l'Observatoire Solaire (`SunDetailView`).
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
    - **Lune** : Texture lunaire exacte, rayon lunaire pointant l'observateur et spline 3D de sa course diurne fermée, avec statut d'horizon en direct (« Visible » ou « Sous horizon »).
    - **Planètes du Système Solaire** : Mercure, Vénus, Mars, Jupiter, Saturne avec ses anneaux, Uranus, Neptune et Pluton projetées avec leurs textures réalistes authentiques et leurs labels nominatifs selon leurs coordonnées horizontales ($Alt, Az$) calculées par `astronomy-engine`.
    - **Étoiles Authentiques du Ciel (`BRIGHT_STARS`)** : Sirius, Bételgeuse, Rigel, Véga, Arcturus, Aldébaran, Capella, Procyon, Canopus, Polaire, etc. modélisées selon leurs couleurs spectrales réelles (Harvard O-B-A-F-G-K-M), leurs aigrettes de diffraction télescopique (✦) et leurs noms géodésiques en temps réel.
    - **Grille Céleste Discrète & Graduations d'Altitude** : Réseau de coordonnées horizontales aérien et semi-transparent (opacité calibrée à 10-20% pour ne pas encombrer la scène), anneaux d'altitude (+15° à +75°, -15° à -75°) enrichis de **graduations d'altitudes textuelles** le long des méridiens (`+60°`, `+45°`, `+30°`, `+15°`, `-15°`, `-30°`, etc.) et ticks horizontaux d'astrolabe.
  - **Télémétrie Astrométrique DMS & Bandeau Crépusculaire avec Plages Horaires** :
    - Coordonnées horizontales d'une précision chirurgicale en Degrés, Minutes et Secondes d'arc ($Alt: \pm DD^\circ MM' SS''$, $Az: DDD^\circ MM' SS''$) actualisées à la seconde.
    - Détection automatique de la phase crépusculaire (Jour, Crépuscule civil, nautique, astronomique ou Nuit complète) avec **sa plage horaire exacte affichée à droite** du bandeau (ex: `06:56 — 07:33`, `08:04 — 19:09`, `20:53 — 06:21`).
  - **Contrôles Temporels Interactifs & Double Affichage** :
    - Stepper temporel : `◀◀` (-1 jour), `◀` (-1 heure), `▶/⏸` (Bascule Temps réel / Pause), `▶` (+1 heure), `▶▶` (+1 jour).
    - Barre d'options rapides directement sous le canevas : filtrage des planètes, étoiles, grille azimutale/altitudinale et modale des paramètres étendus.
    - Intégration en carte `GoldBorderCard` (`SPHÈRE CÉLESTE 3D`) et modale immersive plein écran avec StatusBar translucide et design bilingue (FR / EN / AR avec support RTL).
    - **100% Autonome & Hors-Ligne** : Toutes les textures sont intégrées en base64 au cœur de l'application, sans aucune dépendance réseau.
- **Observatoire Solaire Dynamique NASA SDO (`SunDetailView`)** :
  - **Flux direct en quasi-temps réel (Goddard Space Flight Center)** : 3 canaux scientifiques commutables instantanément (HD calibré, Taches solaires actives du jour via *HMI Continuum*, et Couronne magnétique d'extrême ultraviolet à 1 million de degrés via *AIA 171 Å*).
  - **Orientation céleste à l'instant T (Angle Parallactique $q$)** : Calcul trigonométrique en temps réel orientant le disque solaire à la seconde près selon les coordonnées GPS de l'observateur pour reproduire l'inclinaison apparente exacte vue dans le ciel local.
- **Vue Inverse : La Terre vue du Soleil (NASA DSCOVR / EPIC)** :
  - **Imagerie depuis le Point de Lagrange L1** : Clichés polychromatiques de la Terre entière capturés par le satellite DSCOVR à **1,5 million de kilomètres**, positionné directement entre le Soleil et la Terre.
  - **Coordonnées du Zénith Solaire (Point Sub-Solaire)** : Calcul en direct de la latitude et de la longitude géographiques où le Soleil est à la verticale absolue ($90^\circ$ au zénith) lors de la prise de vue, avec classification géographique automatique de la région illuminée (Péninsule Arabique, Afrique, Europe, Asie, Amériques, Océans).
  - **Stepper Temporel Interactif (◀ / ▶)** : Navigation tactile fluide image par image permettant d'observer la Terre tourner sous le Soleil sur une rotation complète de 24 heures.
- **Instrumentation Scientifique : Éphémérides Solaires NASA JPL Horizons (`JplHorizonsSolarCard`) — Modèle DE440** :
  - **Précision Astrométrique Millimétrique** : Calcul géocentrique et topocentrique conforme aux algorithmes du Jet Propulsion Laboratory (JPL) de la NASA (éphémérides planétaires DE440 / IAU SOFA).
  - **Coordonnées Équatoriales & Ascension Droite / Déclinaison ($\alpha, \delta$)** : Coordonnées astronomiques d'époque en direct avec angle horaire local.
  - **Point Sub-Solaire & Zénith Direct** : Localisation géographique exacte (latitude, longitude, région) du point où le Soleil frappe la Terre à $90^\circ$ au zénith, distance orthodromique grand-cercle par rapport à la ville de l'utilisateur.
  - **Temps de Lumière ($\tau$) & Vitesse Radiale ($dr/dt$)** : Délai exact mis par les photons solaires pour atteindre la Terre ($8\text{m } 18\text{s}$) et vitesse d'éloignement/rapprochement orbital en km/s.
  - **Orientation du Disque Solaire ($P$) & Angle Parallactique ($q$)** : Angle de position du pôle nord solaire ($P$) et rotation apparente du disque par rapport au zénith de l'observateur.
  - **Diamètre Angulaire Apparent & Latitude Héliographique ($B_0$)** : Diamètre angulaire apparent en minutes et secondes d'arc et inclinaison du centre du disque solaire.
  - **Design Conforme Wal-Asr** : `GoldBorderCard`, palette Crème `#F2E7D2` / Émeraude / Or 7-stops, typographie Outfit, bilingue FR / EN / AR avec support RTL natif.
- **Phénomène céleste de la Qibla (`TaamudSunQiblaCard`)** : Calcul trigonométrique en temps réel du passage du Soleil pile au zénith de la Sainte Kaaba (les **28 mai** à 12h18 et **16 juillet** à 12h27 heure de La Mecque).
- **Haute précision astronomique DMS** : Télémétrie en degrés, minutes et secondes d'arc :
  - Hauteur solaire zénithale : $89^\circ 58' 16''$ ($89.9712^\circ$)
  - Déclinaison solaire : $+21^\circ 27' 04''$
  - Écart au zénith parfait : $0^\circ 01' 44''$
  - Ombre projetée : $< 0.5\text{ mm}$ (absence totale d'ombre)
- **Graphique vectoriel interactif SVG** : Modélisation en direct de l'axe solaire, de l'azimut et de l'alignement universel de la Qibla par l'ombre inversée.

### 🌌 3. Cosmologie Coranique · Espace & Temps
- Traité interactif (`QuranSpaceTimeCorrelationCard`) documentant les 5 grandes correspondances célestes et théologiques où le Coran unifie la **direction** ($l'\text{Espace}$ / la Qibla) et le **temps** ($le\text{ Mīqāt}$ / les heures de prière) :
  1. **L'Ombre et le Soleil** : La mesure du temps qui révèle la direction *(Sourate Al-Furqān 25:45-46)*.
  2. **Al-Mashriq et Al-Maghrib** : La fusion de l'espace et du temps *(Sourate Al-Baqarah 2:115 & 2:144)*.
  3. **Les Étoiles** : Horloges de la nuit et boussoles de la Qibla *(Sourates An-Nahl 16:16 & Al-An'ām 6:97)*.
  4. **Le Mīqāt et le Shatr** : Les deux coordonnées cosmiques inséparables de la Prière *(Sourates An-Nisā' 4:103 & Al-Baqarah 2:144)*.
  5. **Le Seigneur des deux Levants et des deux Couchants** : Le cycle des saisons et l'angle azimutal *(Sourate Ar-Rahmān 55:17)*.

### 📖 4. Module Saint Coran Complet (القرآن الكريم)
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
- **Lecteur audio fluide (`expo-audio`)** :
  - Streaming audio haute fidélité avec lecture continue verset par verset ou sourate entière.
  - Mini-lecteur persistant flottant (`QuranMiniPlayer`) avec reprise, pause, navigation et fermeture.
  - Modale de lecture immersive (`QuranModal`) avec surlignage synchronisé du verset en cours d'écoute.

### 🌙 5. Mode AOD (Always-On Display) / Veilleuse Céleste
- Module natif AOD (`AlwaysOnDisplayModal`) transformant le smartphone en station de chevet céleste nocturne épurée.
- **Météo animée Lottie en direct** : Intégration dynamique de `WeatherLottieIcon` affichant la condition météorologique courante et la température avec gestion du cycle jour/nuit.
- **Phase lunaire en photographie réelle NASA** : Affichage photo-réaliste ultra-précis de la Lune via `MoonNasaImage` avec télémétrie en temps réel (âge lunaire et fraction illuminée).
- **Protection anti-burn-in OLED** : Micro-déplacement imperceptible des pixels à intervalle régulier.
- **Gestion oculaire & énergie** : 3 modes de luminosité tactile (Normal, Nuit, Eco OLED), bascule d'affichage des secondes et maintien d'écran actif (`expo-keep-awake`).

### 🧭 6. Boussole Qibla Gyroscopique WGS 84
- Détection magnétique et inertielle en temps réel via les capteurs matériels (`expo-sensors`).
- Calcul géodésique grand-cercle (orthodromique) vers les coordonnées de la Sainte Kaaba ($21.4225241^\circ\text{ N}, 39.8261818^\circ\text{ E}$, élévation $277\text{ m}$).
- Déclinaison magnétique mondiale corrigée en direct (`geomagnetism`).
- Retour haptique tactile (`expo-haptics`) dès l'alignement exact avec l'axe de la Mecque.

### ☀️🌙 7. Éphémérides Célestes & Mécanique Lunaire
- Moteur géocentrique propulsé par **astronomy-engine** :
  - Course solaire : Lever, zénith, coucher, durée du jour et crépuscules civils, nautiques et astronomiques.
  - **Photographies réelles NASA SVS 4310 (`MoonNasaImage`)** : 236 photographies haute définition couvrant le cycle synodique complet (29.53 jours), synchronisées en direct sur l'âge lunaire (`moonAgeDays`) et orientées dans le ciel local selon l'angle parallactique (`parallacticAngle`).
  - **Moteur vectoriel astronomique (`MoonPhaseIcon`)** : Modélisation géométrique SVG exacte du terminateur lunaire et calcul de fraction illuminée normalisée.
  - Calendrier Hégirien Umm Al-Qura dynamique avec suivi des 12 lunaisons et ajustement fin ($\pm 1, \pm 2\text{ jours}$).

### 🌙 8. Observatoire du Nouveau Croissant (*Hilal*) & Générateur de Rapports Temps Réel (Exclusivité 29ᵉ Soir)

> **Spécificité liturgique & canonique** : Cette fonctionnalité majeure et sa fenêtre dédiée **ne s'activent dans l'application qu'au 29ᵉ soir de chaque mois hégirien** (la *Nuit du Doute* / *Laylat ash-Shakk* / nuit d'observation légale). Elle demeure masquée les 28 autres jours du cycle pour préserver la pureté et la lisibilité de l'interface, puis se réveille automatiquement à chaque échéance lunaire pour éclairer le verdict du début de mois (Ramadan, Shawwal/Aïd al-Fitr, Dhul Hijja/Aïd al-Adha, etc.).

- **Dynamisme Temps Réel Intégral & Dépendance GPS Mobile** :
  - **Mode Local (Position GPS du smartphone)** :
    - Détection continue des coordonnées géodésiques WGS-84 réelles du terminal, de son altitude, de la ville active et de son fuseau horaire exact.
    - Tous les paramètres d'observation (coucher du Soleil, coucher de la Lune, retard $Lag$, hauteur topocentrique $h$, élongation $ARCL$ et orientation des cornes) sont recalculés à la seconde près pour l'emplacement physique réel du smartphone. Si l'utilisateur voyage (ex. de Dakar à Paris, Casablanca ou Tokyo), le rapport bascule instantanément sur le ciel crépusculaire de la nouvelle position.
  - **Mode Sainte Kaaba (La Mecque)** :
    - Bascule tactile instantanée via le sélecteur d'en-tête vers les coordonnées sacrées de La Mecque ($21.4225^\circ\text{ N}, 39.8262^\circ\text{ E}$, UTC+3) pour confronter immédiatement la visibilité locale aux critères officiels du calendrier **Oumm al-Qura (KACST)**.

- **Chaîne Astrophysique & Modélisation de Pointe (`astronomyPhysics` & `crescentVisibility`)** :
  - **Conjonction géocentrique universelle (Phase 0° / *Al-Mahaq*)** : Calcul à la seconde près de l'instant de naissance physique de la nouvelle Lune.
  - **Détection bidirectionnelle du coucher lunaire** : Recherche adaptative par rapport au coucher du Soleil ($+1.0\text{ j}$ si la Lune est au-dessus de l'horizon, $-1.0\text{ j}$ si elle est en dessous), éliminant tout saut temporel aberrant de 24h lorsque la Lune se couche avant le Soleil.
  - **Retard sur le Soleil ($Lag = T_{\text{moonset}} - T_{\text{sunset}}$)** et **Hauteur topocentrique au crépuscule ($h$)**.
  - **Limite physique absolue d'André Danjon (1932/1936)** : Invalidation immédiate si l'élongation $ARCL < 7.0^\circ$ (rupture physique du croissant provoquée par l'ombre des reliefs et cratères lunaires).
  - **Modèle de visibilité du Dr. Mohammad Odeh (2004) & Critère de Yallop (HMNAO)** : Classification rigoureuse en Zones A (œil nu), B (aide optique), C (optique uniquement) et D (non visible).
  - **Orientation du limbe et inclinaison des cornes (Jean Meeus ch. 48 & XEphem `moon.c`)** : Calcul trigonométrique sphérique précis de l'angle du limbe éclairé $q$, de l'angle parallactique local $\eta$ et de l'angle zénithal des cornes $\chi = q - \eta$.
  - **Atmosphère réelle & Extinction optique (Copernicus CAMS)** : Intégration en direct de l'épaisseur optique des aérosols (AOD 550 nm), des poussières sahariennes en suspension ($\mu\text{g/m}^3$) et de la visibilité météorologique.

- **Générateur & Partage Natif de Rapports d'Observation (`CrescentReportModal`)** :
  - **Bouton d'en-tête `[📄]` & Bouton d'action doré pleine largeur** : Déclenche l'ouverture de la modal officielle de rapport encadrée par le dégradé d'Or 7-stops.
  - **Synthèse à 3 niveaux** :
    1. Badge de statut d'observation (*« Observation improbable ce soir »* ou *« Observation possible ce soir »*) et critère canonique officiel.
    2. Grille 2×2 des 4 paramètres clés au Maghrib (Hauteur, Élongation, Retard/Lag, Inclinaison des cornes).
    3. Zone de texte brut du rapport officiel complet, parfaitement indenté et structuré.
  - **Partage natif universel** : Envoi immédiat en un clic vers WhatsApp, Telegram, Email, SMS, réseaux sociaux et comités d'observation de la Lune via le menu de partage natif du système d'exploitation.
  - **Multilinguisme natif (Français, Arabe, Anglais)** : Rapport généré dynamiquement dans la langue active de l'utilisateur, avec calligraphie et terminologie astronomique adaptée.
  - **Rapports d'audit de référence** : Étude astrophysique comparative complète archivée dans [`reports/rapport_comparatif_hilal_dakar_mecque.md`](file:///c:/Users/AI_SSE/wal-asr/reports/rapport_comparatif_hilal_dakar_mecque.md) et [`reports/analyse_visibilite_nouveau_croissant.md`](file:///c:/Users/AI_SSE/wal-asr/reports/analyse_visibilite_nouveau_croissant.md).

### 🌤️ 9. Météo Ouverte, Satellites en Direct & Animations Lottie
- **Flux satellitaire infrarouge mondial en direct (NOAA / SSEC RealEarth™)** :
  - Intégration de la mosaïque composite infrarouge globale (*Global IR Composite*) issue de la constellation géostationnaire planétaire : **Meteosat-9/10/11** (Afrique, Europe, Moyen-Orient), **GOES-16/18** (Amériques, Atlantique, Pacifique) et **Himawari-9** (Asie, Océanie).
  - Canal infrarouge thermique 10.7 µm permettant de visualiser en continu la masse nuageuse réelle **de jour comme de nuit** sans discontinuité.
  - Projection cartographique cylindrique équirectangulaire superposée sur le planisphère Terre & Terminateur (`XEphemEarthTerminatorCard`) avec positionnement de la ville locale, de la Sainte Kaaba, du point sous-solaire (*subsolar point*) et du point sous-lunaire (*sublunar point*).
- **Modèles météorologiques numériques haute résolution (Open-Meteo)** :
  - Météo en direct et prévisions horaires 24h sans clé d'API, agrégeant les modèles opérationnels de pointe : **ECMWF IFS** (~9 km, Centre Européen), **GFS** (NOAA, ~13 km) et **ICON** (DWD Allemagne).
  - Télémétrie atmosphérique multicouche : nébulosité globale et étagée (basse, moyenne, haute altitude), humidité relative, pression atmosphérique, point de rosée et radiations solaires directes/diffuses.
- **Animations vectorielles Meteocons** :
  - 43 animations vectorielles fluides et légères de la collection **Meteocons** adaptées en continu au cycle jour/nuit.
- **Cartes de versets thématiques & Partage** :
  - Rapprochement spirituel entre le temps céleste et les passages coraniques (`CelestialVerseCard`, `WeatherVerseCard`, `VerseOfTheDayCard`) et module de partage d'images haute résolution (`VerseShareModal`).

### 🔔 10. Notifications & Notification Permanente
- Moteur de notification propulsé par **Notifee** (`@notifee/react-native`) avec canaux d'importance maximale (`HIGH_IMPORTANCE`).
- Notification permanente de la prière en cours avec barre de progression temporelle et dégradé métallique du thème actif.
- Gestion d'Adhans complets et pré-écoute interactive scrubbable (`AudioScrubberBar`).

---

## 📱 Les 8 Widgets Android Natifs

Wal-Asr intègre **8 widgets écran d'accueil natifs**, adaptables aux thèmes Sombre et Clair, avec contours dorés métalliques 7-stops, typographie officielle **Outfit** et calligraphie **KFGQPC Hafs** :

| Widget | Format | Description |
| :--- | :---: | :--- |
| **1. Standard** | `4×2` | Vue de référence : Prochaine prière en grand format, compte à rebours, tableau complet des 5 prières, date grégorienne et hégirienne. |
| **2. Compact** | `2×2` | Format carré épuré : Prière imminente, compte à rebours dynamique et heure exacte. |
| **3. Hijri** | `2×2` | Calendrier lunaire islamique : Date hégirienne Umm Al-Qura, nom du mois islamique et phase lunaire en direct. |
| **4. Celestial** | `4×2` | Données astronomiques complètes : Azimut, élévation solaire, heures des crépuscules et liseré doré métallisé. |
| **5. Dashboard** | `4×3` | Station de bord panoramique : Fusion des horaires de prière, météo locale en direct, phase lunaire synodique temps réel en en-tête et calendrier hégirien. |
| **6. Banner** | `4×1` | Bandeau ultra-fin pour tête d'écran : Prière imminente et compte à rebours sur une seule ligne discrète. |
| **7. Vertical** | `2×3` | Grille en colonne : Idéal pour les configurations d'écran d'accueil organisées verticalement. |
| **8. Minimal** | `2×1` | Capsule essentielle : La prière imminente et son horaire dans un format passe-partout. |

---

## 🎨 Charte Graphique & Design System

L'application s'appuie sur une identité visuelle signature alliant spiritualité, contraste noble et pureté :

### 🏛️ Les 4 Piliers Chromatiques Inviolables

| Nom | Valeur HEX | Rôle dans l'application |
| :--- | :--- | :--- |
| **Crème Wal-Asr** | `#F2E7D2` | **Calligraphie arabe**, textes principaux en mode sombre, titres de cartes et chiffres sacrés. |
| **Émeraude Nuit** | `#0F4D44` | **Signature Mode Sombre** : Fond de verset récité, boutons d'action, capsules, badges de sourate. |
| **Bleu Pétrole** | `#00798E` | **Signature Mode Clair** : Fond de verset récité, boutons d'action, accents diurnes. |
| **Or Métallique** | `WALASR_GOLD_PALETTE` | **Dégradé 7-stops métallisé** : Encadrement officiel de toutes les grandes cartes (`GoldBorderCard`). |

### ✨ Dégradé d'Or 7-Stops (`GoldBorderCard`)
Toutes les cartes majeures utilisent un dégradé métallique extrait du logo officiel, évitant toute teinte d'or plate :
```
#835e24 (0.00) ➔ #b18336 (0.16) ➔ #cfae68 (0.34) ➔ #f8e8ac (0.51) ➔ #d4b672 (0.69) ➔ #bb8b39 (0.84) ➔ #835e24 (1.00)
```

### 🎭 Variantes Thématiques d'Or
- **Or 24K Céleste** (`gold_24k` / `celeste`) : Éclat jaune or classique et Bleu Pétrole.
- **Bordeaux Impérial** (`bordeaux`) : Nuances profondes rubis et bordeaux noble.
- **Café Précieux** (`cafe`) : Tonalités chaleureuses café et terre d'Orient.

---

## 📁 Architecture du Projet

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
│   │   ├── quran/                   # Lecteur, modales de sourates et récitateurs
│   │   ├── compass/                 # Boussole Qibla gyroscopique
│   │   ├── TaamudSunQiblaCard.tsx   # Observatoire solaire du Ta'āmud (DMS & SVG)
│   │   ├── QuranSpaceTimeCorrelationCard.tsx # Cosmologie Coranique Espace & Temps
│   │   ├── AlwaysOnDisplayModal.tsx # Mode AOD / Veilleuse céleste (Météo Lottie & Lune NASA)
│   │   ├── DynamicBanner.tsx        # Bannières dynamiques du désert (jour/nuit)
│   │   ├── GoldBorderCard.tsx       # Composant de contour métallisé 7-stops
│   │   ├── PrayerHeroCard.tsx       # Carte principale de la prière imminente
│   │   ├── PrayerTimesList.tsx      # Grille des 5 prières quotidiennes
│   │   ├── WeatherCard.tsx          # Météo 24h avec animations Lottie
│   │   ├── WeatherLottieIcon.tsx    # Icône météo Lottie dynamique Meteocons
│   │   ├── MoonNasaImage.tsx        # Rendu photographique réel NASA SVS 4310
│   │   ├── MoonPhaseIcon.tsx        # Tracé géométrique vectoriel du terminateur
│   │   ├── MoonCard.tsx / MoonDetailView.tsx # Phases et terminateur lunaire
│   │   ├── SunDetailView.tsx        # Trajectoire solaire et éphémérides
│   │   ├── CesiumGlobeCard.tsx      # Carte intégrée Globe Terrestre 3D & rotation tactile
│   │   ├── CesiumCosmicGlobeModal.tsx # Modale plein écran Globe 3D & exploration 360°
│   │   ├── XEphemEarthTerminatorCard.tsx # Planisphère Terre & Terminateur (Satellites IR NOAA/SSEC)
│   │   ├── VerseShareModal.tsx      # Partage esthétique de cartes de versets (export image)
│   │   └── SettingsModal.tsx        # Modalité des paramètres complets
│   ├── lib/                         # Moteurs de calcul et services
│   │   ├── earthGlobeHtml.ts        # Moteur WebGL Three.js & empilement NASA GIBS / VIIRS / MODIS
│   │   ├── adhan/                   # Calculs astronomiques des prières (local)
│   │   ├── taamudService.ts         # Calculs géodésiques du zénith à La Mecque
│   │   ├── astronomyMetrics.ts      # Éphémérides et mécanique céleste
│   │   ├── audioService.ts          # Moteur de lecture audio
│   │   ├── hijri.ts                 # Calendrier hégirien Umm Al-Qura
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

## 🛠️ Stack Technique

| Domaine | Technologies |
| :--- | :--- |
| **Plateforme** | [React Native 0.83](https://reactnative.dev/) avec [Expo SDK 55](https://expo.dev/) (Nouvelle Architecture Fabric) |
| **Langage** | [TypeScript 5.3](https://www.typescriptlang.org/) (Typage strict `noImplicitAny`) |
| **Moteurs Célestes & 3D** | WebGL / Three.js (Globe 3D photoréaliste & terminateur dynamique), `adhan-js` (calculs locaux), `astronomy-engine` (éphémérides), NASA SVS 4310 & `geomagnetism` (WGS 84) |
| **Imagerie Satellitaire** | **NASA GIBS** (VIIRS Suomi-NPP, NOAA-20, MODIS Terra, Blue Marble WMS), **NOAA / SSEC RealEarth™** (Constellation Meteosat, GOES-16/18, Himawari-9, Infrarouge thermique 10.7 µm) |
| **Météorologie & NWP** | **Open-Meteo** (Modèles haute résolution ECMWF IFS ~9 km, GFS NOAA ~13 km, DWD ICON) |
| **Notifications** | [@notifee/react-native](https://notifee.app/) (Haute priorité & notification continue avec barre de progression) |
| **Audio** | `expo-audio` (Streaming et lecture continue des récitations coraniques et Adhans) |
| **Capteurs & Écran** | `expo-sensors`, `expo-location`, `expo-haptics`, `expo-keep-awake` |
| **Graphismes & Partage** | `react-native-svg`, `lottie-react-native` (Meteocons), `react-native-view-shot` & `expo-sharing` |
| **Typographie** | `@expo-google-fonts/outfit` & calligraphie arabe sacrée `KFGQPC Uthmanic Hafs` |
| **Persistance** | `@react-native-async-storage/async-storage` |

---

## 🚀 Scripts et Outils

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

# Vérifier l'intégrité des 114 sourates et 6 236 versets du Coran
npm run verify:quran
```

---

## 💻 Installation & Prise en Main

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

## 📄 Licence

Ce projet est distribué sous la **licence MIT**. Vous êtes libre de l'utiliser, de le modifier et de contribuer à son amélioration.
