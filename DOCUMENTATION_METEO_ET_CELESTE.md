# Documentation Technique : Couverture Nuageuse, Données Météo & Vue Terre/Terminateur

Cette documentation détaille l'architecture complète, les sources de données scientifiques, les modèles numériques, les flux satellites, les algorithmes astronomiques et les fichiers sources régissant la **couverture nuageuse**, la **météorologie dynamique** et la **carte mondiale Terre & Terminateur (XEphem)** dans Wal-Asr.

---

## 1. Vue d'ensemble de l'Architecture

Wal-Asr intègre un pipeline de données hybride associant :
1. **Un flux d'imagerie satellitaire infrarouge mondial en temps réel** (NOAA / SSEC) pour la cartographie des masses nuageuses planétaires.
2. **Une API météorologique multi-modèles à haute résolution** (Open-Meteo) pour les estimations numériques atmosphériques (nébulosité, humidité, pression, vent, etc.).
3. **Un moteur astronomique de haute précision** dérivé de **XEphem / libastro** et d'**astronomy-engine** pour le calcul du terminateur jour/nuit, du subsolar point, du sublunar point et de la réfraction atmosphérique.
4. **Un modèle d'optique physique atmosphérique** simulant en temps réel l'impact de la nébulosité et des aérosols sur le ciel, le crépuscule et la visibilité des astres.

```
                    ┌──────────────────────────────────────────────┐
                    │ NOAA / SSEC (RealEarth™ Global IR Composite) │
                    └──────────────────────┬───────────────────────┘
                                           │ Flux Tuiles Infrarouge (PNG)
                                           ▼
┌─────────────────────────┐       ┌───────────────────────────────────┐
│ Open-Meteo (ECMWF, GFS) │       │   XEphemEarthTerminatorCard.tsx   │
│  - cloud_cover (0-100%) │──────▶│   - Rendu planisphère mondial     │
│  - low/mid/high tiers   │       │   - Calque satellite infrarouge   │
│  - aod & poussières CAMS│       │   - Courbe terminateur Jour/Nuit  │
└────────────┬────────────┘       │   - Points sous-solaire & lunaire │
             │                    └───────────────────────────────────┘
             ▼
┌─────────────────────────┐       ┌───────────────────────────────────┐
│ astronomyPhysics.ts     │──────▶│ DynamicBanner.tsx & WeatherCard   │
│  - Extinction optique   │       │  - Ciel dynamique crépusculaire   │
│  - Réfraction & Seeing  │       │  - Transparence et couleur brume  │
└─────────────────────────┘       └───────────────────────────────────┘
```

---

## 2. Imagerie Satellitaire Mondiale de la Couverture Nuageuse

### 2.1. Source & Partenariat Scientifique
* **Organismes émetteurs** : 
  - **NOAA** (*National Oceanic and Atmospheric Administration*, États-Unis).
  - **SSEC** (*Space Science and Engineering Center*), Université du Wisconsin–Madison.
  - Plateforme de distribution : **RealEarth™** (`https://realearth.ssec.wisc.edu`).

### 2.2. Constellation Satellitaire Utilisée
La texture nuageuse affichée sur le planisphère n'est pas une simple illustration statique, mais une **mosaïque composite infrarouge globale (*Global IR Composite*)** actualisée en continu, compilant les données de la constellation géostationnaire mondiale :
* **GOES-East (GOES-16)** : Couverture Amériques, Atlantique et Caraïbes.
* **GOES-West (GOES-18)** : Couverture Pacifique oriental et Amérique du Nord.
* **Meteosat (Meteosat-9 / Meteosat-10 / Meteosat-11)** : Couverture Europe, Afrique et Atlantique oriental.
* **Himawari-9** (JMA / Japon) : Couverture Asie orientale, Océanie et Pacifique occidental.

### 2.3. Caractéristiques Techniques du Flux
* **Canal radiométrique** : Infrarouge thermique 10.7 µm (IR long-wave window). Ce canal permet de visualiser la masse nuageuse **de jour comme de nuit** sans interruption par réflexion lumineuse.
* **Format & Projection** :
  - Source : tuiles XYZ RealEarth en **Mercator sphérique** ; le niveau `z=0` n'est pas utilisé.
  - La mosaïque `z=1` assemble les quatre tuiles monde et les place dans les deux bandes de latitude couvertes par Mercator (`±85,05°`) sur le planisphère équirectangulaire.
  - Les régions polaires au-delà de `±85,05°` restent transparentes.
* **Point d'accès réseau utilisé dans le code** :
  ```
  https://realearth.ssec.wisc.edu/tiles/globalir/1/{x}/{y}.png
  ```
* **Fichier implémentant le rendu** :
  - [`src/components/GlobalSatelliteCloudLayer.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/GlobalSatelliteCloudLayer.tsx) assemble les quatre tuiles, applique l'opacité et signale explicitement les erreurs de chargement.
  - Les cartes [`XEphemEarthTerminatorCard.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/XEphemEarthTerminatorCard.tsx) et [`KaabaObservatoryCard.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/KaabaObservatoryCard.tsx) utilisent cette couche partagée :
  ```tsx
  {showClouds && <GlobalSatelliteCloudLayer />}
  ```

---

## 3. Données Numériques de Couverture Nuageuse (API Open-Meteo)

### 3.1. Fournisseur & Modèles Numériques de Prévision (NWP)
Les pourcentages chiffrés de nébulosité affichés dans l'application (sur le badge `Nuages : X%`, dans la carte météo et sur les widgets) proviennent de l'API Open-Meteo (`https://api.open-meteo.com/v1/forecast`), qui agrège les meilleurs modèles météorologiques opérationnels mondiaux :
1. **ECMWF IFS** (*Centre européen pour les prévisions météorologiques à moyen terme*) : Résolution spatiale ~9 km, modèle de référence mondial pour l'humidité et les profils nuageux multicouches.
2. **GFS** (*Global Forecast System*, NOAA NCEP) : Résolution ~13 km.
3. **ICON** (*Deutscher Wetterdienst*, Allemagne) : Résolution ~13 km globale, haute précision pour le continent africain et l'Europe.

### 3.2. Paramètres Atmosphériques Récupérés
Dans [`src/lib/weatherService.ts`](file:///c:/Users/AI_SSE/wal-asr/src/lib/weatherService.ts), les champs de l’endpoint de prévision Open-Meteo sont des estimations de modèle, pas des observations de station :
```typescript
const atmosphericFields =
  'current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,' +
  'wind_speed_10m,wind_direction_10m,precipitation,rain,showers,surface_pressure,pressure_msl,' +
  'cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,' +
  'visibility,direct_normal_irradiance,diffuse_radiation,' +
  'dew_point_2m,soil_temperature_0cm,temperature_850hPa,temperature_500hPa,temperature_200hPa';
```

| Paramètre API | Signification | Unité | Utilisation dans Wal-Asr |
| :--- | :--- | :---: | :--- |
| `cloud_cover` | Couverture nuageuse totale | % | Badge interactif `Nuages : X%`, synthèse d'accueil, widget |
| `cloud_cover_low` | Nébulosité basse (stratus, cumulus, < 2 km) | % | Calcul d'extinction solaire, opacité du terminateur |
| `cloud_cover_mid` | Nébulosité moyenne (altocumulus, 2-6 km) | % | Diffusion lumineuse, atténuation crépusculaire |
| `cloud_cover_high` | Nébulosité haute (cirrus, > 6 km) | % | Halo lunaire, diffraction de l'aube et du couchant |
| `surface_pressure` | Pression atmosphérique estimée au niveau du lieu | hPa | Réfraction atmosphérique et affichage de la pression locale |
| `pressure_msl` | Pression estimée ramenée au niveau moyen de la mer | hPa | Indication de pression comparable entre altitudes; ce n'est pas à elle seule une analyse synoptique |
| `dew_point_2m` | Température estimée du point de rosée à 2 m | °C | Accordéon Humidité : condensation, moiteur de l'air, risque de brouillard |
| `soil_temperature_0cm` | Température modélisée de la surface du sol à 0 cm | °C | Accordéon Humidité : état thermique estimé du sol; ne représente pas une chaussée particulière |
| `temperature_850hPa` | Température à ~1 500 m d'altitude | °C | Accordéon Atmosphère : température à la base des nuages bas (stratus) |
| `temperature_500hPa` | Température à ~5 500 m d'altitude | °C | Accordéon Atmosphère : étage moyen de la troposphère (altocumulus) |
| `temperature_200hPa` | Température à ~12 000 m (tropopause) | °C | Accordéon Atmosphère : cirrus de glace, turbulence en haute altitude |
| `aerosol_optical_depth` | Épaisseur optique des aérosols (CAMS) | sans dim. | Calcul d'Harmattan / brume saharienne dans le ciel |
| `dust` | Concentration de poussières désertiques | µg/m³ | Voile atmosphérique et atténuation stellaire |

### 3.3. Intérêt Météorologique & Astronomique des Nouveaux Paramètres Thermiques
1. **Point de rosée (`dew_point_2m`)** :
   - Estime la température à laquelle l'air ambiant doit être refroidi pour que la vapeur d'eau condense en gouttelettes de rosée ou en brouillard.
   - Contrairement à l'humidité relative qui varie fortement avec la température du jour, le point de rosée est un indicateur du contenu en vapeur d'eau :
     - $< 10\ ^\circ\text{C}$ : Air sec et net, transparence céleste optimale.
     - $10 - 15\ ^\circ\text{C}$ : Confort hygrothermique idéal.
     - $16 - 19\ ^\circ\text{C}$ : Légère sensation de moiteur.
     - $20 - 23\ ^\circ\text{C}$ : Air lourd, inconfortable, moiteur tropicale.
     - $\ge 24\ ^\circ\text{C}$ : Chaleur accablante, évaporation corporelle bloquée.
2. **Température du sol (`soil_temperature_0cm`)** :
   - Estime la température du sol à sa surface; cette variable ne mesure pas spécifiquement le bitume et n'est pas une observation au sol.
3. **Profil vertical par niveau de pression (`850 hPa`, `500 hPa`, `200 hPa`)** :
   - `temperature_850hPa` (~1 500 m) : Détecte les inversions thermiques nocturnes piégeant brumes et pollutions.
   - `temperature_500hPa` (~5 500 m) : Reflète l'advection d'air froid d'altitude favorisant l'instabilité orageuse.
   - `temperature_200hPa` (~12 000 m) : Surveille la tropopause (généralement entre $-50\ ^\circ\text{C}$ et $-60\ ^\circ\text{C}$), région où se condensent les cristaux de glace des cirrus.

---

## 4. Calcul du Terminateur Jour/Nuit Céleste (Moteur XEphem / libastro)

Le terminateur (la ligne de séparation séparant l'hémisphère éclairé par le Soleil de l'hémisphère plongé dans la nuit) est calculé en coordonnées sphériques exactes selon les principes du célèbre logiciel d'astronomie **XEphem** (`earthmenu.c: e_issunlit`).

### 4.1. Point Sous-Solaire (*Subsolar Point*)
Le zénith solaire terrestre correspond à la coordonnée géographique où le Soleil est exactement à 90° au-dessus de l'horizon local :
* **Latitude sous-solaire** : $\delta_\odot$ (Déclinaison géocentrique du Soleil, variant entre $-23.44°$ et $+23.44°$).
* **Longitude sous-solaire** :
  $$\lambda_\odot = \alpha_\odot - \text{GMST}$$
  où $\alpha_\odot$ est l'ascension droite du Soleil et $\text{GMST}$ est le temps sidéral moyen de Greenwich.

### 4.2. Équation Analytique du Terminateur
Pour chaque longitude $\lambda \in [-180°, +180°]$, la latitude $\phi$ sur le terminateur vérifie la relation d'altitude solaire nulle ($h = 0°$) :
$$\sin(h) = \sin(\phi)\sin(\delta_\odot) + \cos(\phi)\cos(\delta_\odot)\cos(\lambda - \lambda_\odot) = 0$$
Ce qui donne la latitude exacte du terminateur :
$$\tan(\phi) = -\frac{\cos(\lambda - \lambda_\odot)}{\tan(\delta_\odot)}$$

Dans [`src/components/XEphemEarthTerminatorCard.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/XEphemEarthTerminatorCard.tsx#L46-L86) :
* Le code calcule la frontière jour/nuit géométrique standard (`twilightOffsetDeg = 0`).
* Le code calcule également le crépuscule civil (`twilightOffsetDeg = -6°`), créant un dégradé réaliste de pénombre entre le plein jour et la nuit noire.

---

## 5. Exploitation Physique des Nuages dans l'Application

Les données de couverture nuageuse ne sont pas de simples chiffres passifs ; elles influent dynamiquement sur toute l'interface :

1. **Bannière Dynamique du Ciel ([`DynamicBanner.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/DynamicBanner.tsx) & [`skyBodies.ts`](file:///c:/Users/AI_SSE/wal-asr/src/lib/skyBodies.ts))** :
   - **Étoiles astronomiques Harvard réelles** : l'extinction stellaire intègre la masse d'air à l'horizon (`smoothstep(0.5, 3.5, st.alt)`) et l'atténuation nuageuse continue :
     ```typescript
     const cloudDim = 1 - 0.35 * clamp(opt.cloudCoverPct / 100, 0, 1);
     const effectiveStarOp = starOpacity * horizonFade * cloudDim;
     ```
   - **Couches atmosphériques dynamiques vectorielles** générées en SVG :
     - Cirrus fins d'altitude (`high > 15 || effectiveCloud >= 20`).
     - Cumulus volumétriques à double ombrage (`effectiveCloud >= 18`).
     - Nappe de stratocumulus continue (`effectiveCloud >= 50`).
     - Voile d'aérosols et brume d'Harmattan assombrie la nuit (`dust > 25 || aod > 0.25`).
     - Précipitations réelles (gouttes de pluie et brume inclinées par la vitesse du vent).
     - Nappes de brouillard denses (`visibilityM < 3000` ou WMO 741/701).
   - L'éclairage diffus du paysage et des collines est modulé par l'atténuation du ciel couvert (`overcastDampen`).
2. **Observatoire de la Sainte Kaaba ([`KaabaObservatoryCard.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/KaabaObservatoryCard.tsx))** :
   - Évalue la qualité d'observation céleste (Seeing astronomique, réfraction et extinction) en temps réel à La Mecque en interrogeant la météo locale en direct via Open-Meteo.
3. **Interface Application & Widgets Android ([`WeatherLottieIcon.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/WeatherLottieIcon.tsx), [`prayer_widget_full.xml`](file:///c:/Users/AI_SSE/wal-asr/android/app/src/main/res/layout/prayer_widget_full.xml))** :
   - Dans l'application : animations vectorielles Lottie (Meteocons) étalonnées au pixel près par compensation optique (`OPTICAL_SCALE`).
   - Sur les widgets Android : icônes météo haute fidélité (78dp dans le widget 4×4 Full), pastilles d'indices atmosphériques (humidité, vent, pression, visibilité, précipitations) et prévisions horaires synchronisées.

---

## 6. Cycle de Vie, Fréquence et Cache

* **Fréquence active** : Requête toutes les **15 minutes** en utilisation continue ([`App.tsx` ligne 674](file:///c:/Users/AI_SSE/wal-asr/App.tsx#L674)).
* **Retour au premier plan** : Requête automatique si l'application est réactivée après plus de **10 minutes** de veille ([`App.tsx` ligne 807](file:///c:/Users/AI_SSE/wal-asr/App.tsx#L807)).
* **Cache double niveau** :
  - Mémoire vive : `memoryWeatherCache`.
  - Persistant : `AsyncStorage: WALASR_WEATHER_CACHE`.
  - Durée de rétention maximale : **12 heures** (`CACHE_MAX_AGE_MS = 12 * 3600 * 1000`).
  - Rayon de tolérance géographique : **~25 km** (`0.25°`).
* **Résilience réseau** : Si la connexion est indisponible, l'application recalcule instantanément la position du Soleil, de la Lune et du terminateur sans bloquer l'affichage, et applique les dernières données satellitaires et météorologiques sauvegardées.

---

## 7. Références des Fichiers Sources

| Fichier | Rôle dans la chaîne de traitement |
| :--- | :--- |
| [`src/components/XEphemEarthTerminatorCard.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/XEphemEarthTerminatorCard.tsx) | Rendu SVG du planisphère mondial, intégration du calque satellite RealEarth, calcul mathématique du terminateur et affichage du badge `Nuages : X%`. |
| [`src/lib/weatherService.ts`](file:///c:/Users/AI_SSE/wal-asr/src/lib/weatherService.ts) | Client réseau Open-Meteo & Air Quality CAMS, extraction de `cloud_cover`, `cloud_cover_low/mid/high`, gestion du cache et simulation de secours. |
| [`src/lib/astronomyPhysics.ts`](file:///c:/Users/AI_SSE/wal-asr/src/lib/astronomyPhysics.ts) | Modélisation physique de l'atmosphère, de la visibilité en mètres et de l'extinction lumineuse. |
| [`src/lib/ephemeris.ts`](file:///c:/Users/AI_SSE/wal-asr/src/lib/ephemeris.ts) | Calculs de position des corps célestes, seeing atmosphérique et indice de clarté du ciel. |
| [`src/components/WeatherCard.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/WeatherCard.tsx) | Écran météo principal injectant `weather.cloudCoverPct` dans la carte terminateur et détaillant les prévisions horaires/7 jours. |
| [`src/components/WeatherLottieIcon.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/WeatherLottieIcon.tsx) | Composant d'icône Meteocons vectorielle avec étalonnage optique adaptatif (`OPTICAL_SCALE`) garantissant une taille perçue uniforme pour les 43 conditions. |
| [`src/components/DynamicBanner.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/DynamicBanner.tsx) | Rendu de la bannière dynamique du ciel modulée par la nébulosité, les aérosols et la position des astres. |
| [`src/lib/skyBodies.ts`](file:///c:/Users/AI_SSE/wal-asr/src/lib/skyBodies.ts) | Calcul vectoriel astronomique des trajectoires Soleil/Lune, phase lunaire orientée et étoiles réelles Harvard sous influence nuageuse. |
| [`src/lib/tidesService.ts`](file:///c:/Users/AI_SSE/wal-asr/src/lib/tidesService.ts) | Modélisation semi-diurne des marées océaniques et composante gravitationnelle en phase avec la syzygie lunaire et le calendrier hégirien. |
