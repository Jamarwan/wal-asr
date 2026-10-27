# Documentation technique — Horaires de prière et calendriers

Ce document décrit le calcul des horaires de prière et le traitement des dates grégoriennes et hégiriennes dans Wal-Asr. Il couvre les entrées, les conventions de calcul, les fuseaux horaires, les calendriers d'affichage, les notifications, les widgets, les vérifications disponibles et les limites à connaître.

> **Périmètre et prudence** — Les horaires sont des résultats calculés à partir d'une position, d'une date, d'une convention et d'un modèle solaire. Le calendrier hégirien local est une estimation astronomique de type Oumm al-Qura. Ni l'un ni l'autre ne remplacent les horaires d'une autorité religieuse ou d'un calendrier officiellement publié pour un lieu donné. Une différence d'une ou plusieurs minutes peut provenir de la convention retenue, de l'altitude, des conditions atmosphériques, des arrondis ou d'une décision locale.

---

## 1. Architecture générale

Le calcul et la présentation sont répartis en couches :

```text
Réglages / position GPS ou ville
    ├── latitude, longitude
    ├── fuseau IANA et décalage de secours
    ├── méthode, madhhab, règles de hautes latitudes
    └── corrections manuelles en minutes
            │
            ▼
src/lib/prayerService.ts
    ├── adapte les paramètres de l'application
    ├── appelle le moteur solaire/prière embarqué
    ├── détermine l'état courant et les prochaines prières
    ├── formate les heures dans le fuseau du lieu
    └── ajoute les repères nocturnes et la Qibla
            │
            ├── PrayerTimesList.tsx / PrayerHeroCard.tsx
            ├── notifications/prayerNotifications.ts
            └── widget/refreshPrayerWidgetsTask.ts

Date et fuseau de la localisation
    ├── src/lib/timeZoneUtils.ts
    ├── CalendarCard.tsx / PrayerTimesList.tsx
    └── src/lib/hijri.ts
            │
            ├── dates grégoriennes civiles
            └── date hégirienne calculée localement
                    └── vérification réseau facultative UAQ
```

### Responsabilités principales

| Fichier | Responsabilité |
|---|---|
| [`src/lib/prayerService.ts`](./src/lib/prayerService.ts) | Point d'entrée applicatif des horaires, adaptations de paramètres, état de la prière, vendredi/Joumou'a, formatage et résumé. |
| [`src/lib/adhan/PrayerTimes.ts`](./src/lib/adhan/PrayerTimes.ts) | Calcul Fajr, lever, Dhuhr, Asr, coucher, Maghrib et Isha; corrections et arrondis. |
| [`src/lib/adhan/SolarTime.ts`](./src/lib/adhan/SolarTime.ts) | Transit solaire, lever/coucher et angles horaires à partir des coordonnées solaires. |
| [`src/lib/adhan/Astronomical.ts`](./src/lib/adhan/Astronomical.ts) et [`src/lib/adhan/SolarCoordinates.ts`](./src/lib/adhan/SolarCoordinates.ts) | Formules solaires, temps sidéral, déclinaison, ascension droite et interpolation des instants. |
| [`src/lib/adhan/CalculationMethod.ts`](./src/lib/adhan/CalculationMethod.ts) | Paramètres propres aux méthodes de calcul embarquées. |
| [`src/lib/adhan/PolarCircleResolution.ts`](./src/lib/adhan/PolarCircleResolution.ts) | Résolution des jours où les événements solaires requis ne se produisent pas. |
| [`src/lib/adhan/SunnahTimes.ts`](./src/lib/adhan/SunnahTimes.ts) | Milieu de la nuit et dernier tiers de la nuit. |
| [`src/lib/timeZoneUtils.ts`](./src/lib/timeZoneUtils.ts) | Conversion entre instants et dates/heures civiles de la localisation, avec prise en charge IANA et DST. |
| [`src/lib/hijri.ts`](./src/lib/hijri.ts) | Adaptation de la date hégirienne à la date civile du lieu, ajustement utilisateur, libellés et jours remarquables. |
| [`src/lib/hijriUmmAlQura.ts`](./src/lib/hijriUmmAlQura.ts) | Ancres calendaires, critère astronomique local et parcours des mois hégiriens. |
| [`src/lib/hijriSyncService.ts`](./src/lib/hijriSyncService.ts) | Vérification facultative auprès de miroirs Aladhan en mode `UAQ`, cache hors ligne et fêtes renvoyées par l'API. |
| [`src/components/CalendarCard.tsx`](./src/components/CalendarCard.tsx) | Calendrier de consultation et navigation par jour, semaine, mois et année. |
| [`src/components/PrayerTimesList.tsx`](./src/components/PrayerTimesList.tsx) | Liste du jour et tableaux de prières pour plusieurs jours. |
| [`src/notifications/prayerNotifications.ts`](./src/notifications/prayerNotifications.ts) | Construction et programmation des rappels et notifications de prière. |
| [`src/widget/refreshPrayerWidgetsTask.ts`](./src/widget/refreshPrayerWidgetsTask.ts) | Préparation et synchronisation des données des widgets; refuse une mise à jour si le fuseau GPS n'est pas confirmé. |
| [`android/app/src/main/java/com/walasr/app/widget/PrayerWidgetAvailability.kt`](./android/app/src/main/java/com/walasr/app/widget/PrayerWidgetAvailability.kt) | Remplace les données natives mises en cache par un état explicite lorsque le fuseau du lieu est indisponible. |
| [`src/lib/settingsService.ts`](./src/lib/settingsService.ts) | Types, réglages par défaut, méthodes disponibles et profils régionaux automatiques. |

---

## 2. Modèle temporel et fuseau de la localisation

### 2.1 Instant et heure affichée sont deux choses distinctes

Les horaires calculés sont des objets `Date`, c'est-à-dire des instants sur la ligne de temps. La chaîne `HH:MM` est produite ensuite pour l'affichage dans le fuseau du lieu observé. Le fuseau du téléphone n'est donc pas la source de vérité souhaitée pour afficher une ville sélectionnée dans un autre fuseau.

Les fonctions de [`src/lib/timeZoneUtils.ts`](./src/lib/timeZoneUtils.ts) établissent cette séparation :

- `getLocationDateParts(date, timeZone, fallbackOffsetSeconds)` extrait année, mois, jour et heure civile dans le fuseau IANA indiqué.
- `utcOffsetSecondsAt(timeZone, instant, fallbackOffsetSeconds)` obtient le décalage effectif à cet instant; le résultat peut varier selon l'heure d'été ou d'hiver.
- `getLocationCalendarDate(year, month, day, timeZone, fallbackOffsetSeconds)` convertit une date civile du lieu en un instant d'ancrage à midi local.
- `addLocationCalendarDays(...)` avance dans le calendrier civil du lieu; il ne suppose pas qu'une journée locale vaut toujours exactement 24 heures.
- Si le fuseau IANA est absent ou invalide, les fonctions peuvent utiliser le décalage explicite fourni par l'appelant. Ce repli fixe ne peut pas, à lui seul, représenter les futurs changements DST.

Le formatage dans `prayerService.ts` calcule le décalage valable à la date de chaque prière avant de produire l'heure murale. À défaut de fuseau IANA, il utilise le décalage fourni en minutes, ou le décalage de l'appareil lorsque celui-ci n'est pas fourni.

**Garde-fou de l'interface GPS** — En mode GPS, le fuseau est accepté uniquement depuis une réponse météo non simulée dont les coordonnées correspondent à la position active et dont le nom IANA est valide. Tant qu'il n'est pas confirmé, l'accueil masque les horaires, le calendrier et les éphémérides dépendants de l'heure locale; l'onglet Prières affiche un état explicite. Le planificateur supprime les notifications et alarmes précédentes et efface son contexte persistant afin qu'un événement en arrière-plan ne recrée pas un plan fondé sur un ancien lieu ou un offset UTC de secours. Les widgets natifs ne conservent pas les dernières données affichables : leur charge utile persistée est remplacée par un état d'indisponibilité localisé, qui remplace leur contenu et annule la notification permanente jusqu'à la confirmation d'un fuseau valide. La tâche de rafraîchissement en arrière-plan applique la même règle. Le repli à zéro n'est donc jamais présenté comme une heure GPS fiable. En mode Ville, le fuseau IANA de la ville reste la référence.

### 2.2 Date civile de calcul

`getPrayerTimesForLocation(...)` prend un instant `Date` et l'ancre au jour civil de la localisation avant d'instancier le moteur. Les calendriers et listes journalières construisent également les jours depuis les composantes civiles du lieu, puis repassent par `getLocationCalendarDate`.

La date grégorienne est le calendrier civil de référence pour identifier le jour et le jour de semaine. Les mois de l'interface sont indexés de 1 à 12; les API JavaScript `Date` utilisent en interne des mois indexés de 0 à 11. Les années bissextiles grégoriennes suivent la règle civile habituelle : divisibles par 4, sauf les siècles non divisibles par 400.

> **Limitation importante du moteur de prière** — L'ancrage local produit un instant à midi dans le fuseau du lieu, mais `SolarTime` et `PrayerTimes` lisent ensuite l'année, le mois et le jour avec les accesseurs locaux de `Date` (`getFullYear()`, `getMonth()`, `getDate()`) du fuseau système de l'appareil. Si le midi du lieu tombe sur un autre jour civil dans le fuseau de l'appareil — cas possible entre fuseaux très éloignés, notamment près de la ligne de changement de date — les composantes transmises au moteur peuvent donc désigner le jour voisin. Le test E10 décrit plus bas valide des zones représentatives, mais ne couvre pas ce cas extrême. La prise en charge complète de toute combinaison entre fuseau appareil et fuseau cible ne doit pas être revendiquée tant que le moteur ne reçoit pas des composantes civiles explicites ou une date normalisée indépendamment du fuseau système.

### 2.3 Heure d'été et limites de conversion

Avec un fuseau IANA valide, le décalage est déterminé pour l'instant considéré, pas figé à la valeur actuelle du téléphone. Cela évite, par exemple, d'appliquer l'offset d'hiver à une date d'été. L'ancrage à midi réduit également l'exposition aux transitions DST qui se produisent généralement la nuit.

Les heures civiles qui tombent dans une heure inexistante ou répétée lors d'un changement d'offset nécessitent une politique de résolution. `wallTimeToInstant` estime l'offset puis effectue une seconde résolution si l'offset a changé; ce comportement doit rester couvert par les tests lorsque cette fonction est étendue.

> **Limite de couverture à garder visible** — L'audit d'intégration exerce Paris au changement d'heure, Tokyo et le passage de date à New York. Ce jeu de tests est une couverture représentative, pas une preuve de conformité de chaque zone IANA, de chaque transition historique ni de chaque situation aux abords de la ligne de changement de date.

---

## 3. Horaires de prière : conventions et paramètres

### 3.1 Entrées du calcul

L'API applicative `getPrayerTimesForLocation(...)` reçoit :

1. latitude et longitude en degrés;
2. un instant associé au jour à calculer;
3. une méthode de calcul;
4. le madhhab choisi pour l'angle d'Asr;
5. des corrections manuelles par événement, en minutes;
6. une règle de hautes latitudes;
7. une politique de résolution du cercle polaire;
8. le décalage UTC du lieu en solution de repli;
9. les options de langue et de libellé de Joumou'a;
10. un identifiant de fuseau IANA facultatif.

Les coordonnées sont stockées dans `Coordinates(latitude, longitude)`; le noyau solaire de prière ne reçoit pas d'altitude d'observateur. L'altitude locale, l'horizon topographique, le relief environnant, les bâtiments et les conditions météorologiques ne sont donc pas des entrées directes de ce calcul.

### 3.2 Méthodes embarquées

Les angles de Fajr et d'Isha désignent la dépression solaire sous l'horizon. Un intervalle d'Isha en minutes remplace l'angle d'Isha. Les ajustements listés ci-dessous sont les `methodAdjustments` intégrés au code; ils s'ajoutent aux corrections manuelles de l'utilisateur.

| Méthode (`CalculationMethodKey`) | Fajr | Isha | Autres paramètres intégrés |
|---|---:|---:|---|
| `MuslimWorldLeague` | 18° | 17° | Dhuhr +1 min |
| `Egyptian` | 19,5° | 17,5° | Dhuhr +1 min |
| `Karachi` | 18° | 18° | Dhuhr +1 min |
| `UmmAlQura` | 18,5° | 90 min après le coucher | Isha en intervalle, pas en angle |
| `Dubai` | 18,2° | 18,2° | Lever −3 min; Dhuhr, Asr et Maghrib +3 min |
| `MoonsightingCommittee` | 18° | 18° | Dhuhr +5 min; Maghrib +3 min; ajustement saisonnier spécial documenté ci-dessous |
| `NorthAmerica` | 15° | 15° | Dhuhr +1 min |
| `Kuwait` | 18° | 17,5° | — |
| `Qatar` | 18° | 90 min après le coucher | Isha en intervalle |
| `Singapore` | 20° | 18° | Dhuhr +1 min; arrondi de méthode configuré vers le haut |
| `Tehran` | 17,7° | 14° | Maghrib à un angle solaire de 4,5° lorsque les conditions du moteur sont satisfaites |
| `Turkey` | 18° | 17° | Lever −7 min; Dhuhr +5 min; Asr +4 min; Maghrib +7 min |
| `Other` | 0° | 0° | Aucun angle de crépuscule défini; choix réservé à une configuration explicitement maîtrisée |
| `Jafari` | 16° | 14° | — |
| `GulfRegion` | 19,5° | 90 min après le coucher | Isha en intervalle |
| `UOIF` | 12° | 12° | — |
| `Russia` | 16° | 15° | — |
| `JAKIM` | 20° | 18° | — |
| `Tunisia` | 18° | 18° | — |
| `Algeria` | 18° | 17° | — |
| `KEMENAG` | 20° | 18° | — |
| `Morocco` | 19° | 17° | — |
| `Lisbon` | 18° | 18° | — |
| `Jordan` | 18° | 18° | — |

Ces profils sont des conventions de calcul encodées. La présence d'un nom d'organisation ou de pays ne garantit pas que les réglages correspondent à la dernière circulaire publiée par cette autorité. Les descriptions visibles dans [`src/lib/settingsService.ts`](./src/lib/settingsService.ts) et les paramètres exécutés dans [`src/lib/adhan/CalculationMethod.ts`](./src/lib/adhan/CalculationMethod.ts) doivent être maintenus ensemble.

### 3.3 Profil régional automatique

`getAutomatedPrayerProfile(...)` de `settingsService.ts` propose un profil à partir du pays, du code pays et de la latitude. Le profil combine une méthode, un madhhab et une règle de hautes latitudes. Il s'agit d'une présélection logicielle fondée sur des groupes géographiques, et non d'une détection de l'autorité suivie par l'utilisateur.

Le profil automatique ne doit pas écraser le choix manuel sans consentement. Les réglages initiaux du projet sont MWL, madhhab Shafi'i, règle du milieu de la nuit et résolution `AqrabBalad`; le mode de localisation initial est GPS.

### 3.4 Madhhab et Asr

Le calcul de l'après-midi utilise la longueur d'ombre requise après le zénith solaire :

```text
cot(h_Asr) = n + tan(|latitude − déclinaison solaire|)
```

- Shafi'i : `n = 1`.
- Hanafi : `n = 2`.

À paramètres identiques, la condition Hanafi demande une ombre plus longue et donne donc un Asr plus tardif que le facteur 1. L'interface de configuration expose ces deux choix; ils sont distincts de la méthode d'angle Fajr/Isha.

---

## 4. Étapes de calcul des horaires

### 4.1 Coordonnées du Soleil et transit

Le moteur embarqué calcule des coordonnées solaires pour le jour, ainsi que des coordonnées aux jours voisins afin de corriger/interpoler le transit et les franchissements d'angles horaires. Les formules se trouvent dans `SolarCoordinates.ts` et `Astronomical.ts` et sont adaptées des algorithmes astronomiques classiques.

Pour latitude géographique `φ`, déclinaison solaire `δ` et angle horaire local `H`, l'altitude géométrique `h` suit la relation sphérique :

```text
sin(h) = sin(φ) sin(δ) + cos(φ) cos(δ) cos(H)
```

Le transit est le passage du Soleil au méridien local; il ne signifie pas que le Soleil est au zénith. La longitude déplace l'heure du transit, tandis que la latitude et la déclinaison contrôlent l'altitude et les horaires de lever/coucher. La correction du transit inclut l'évolution de la position solaire.

### 4.2 Lever et coucher du Soleil

`SolarTime` recherche les franchissements de l'altitude géométrique `−50/60°`, soit environ `−0,8333°`. Ce seuil conventionnel combine une réfraction atmosphérique moyenne proche de 34 minutes d'arc et le demi-diamètre solaire proche de 16 minutes d'arc.

Le seuil n'est pas une mesure de l'horizon réel. La pression, la température, la réfraction inhabituelle, l'altitude de l'observateur, l'horizon topographique et les obstacles locaux peuvent décaler l'observation visible.

### 4.3 Fajr et Isha

- **Fajr** est calculé par franchissement de l'angle Fajr avant le transit.
- **Isha** est calculée par franchissement de l'angle Isha après le transit, sauf si la méthode définit un délai fixe après Maghrib.
- Pour les profils avec Isha en minutes, le moteur ajoute l'intervalle au coucher du Soleil.
- Les règles de hautes latitudes fournissent une limite de nuit lorsque le franchissement angulaire attendu est absent ou trop extrême.

Le moteur applique également une borne de sécurité interne : si le résultat angulaire de Fajr/Isha est manquant ou dépasse la limite de nuit calculée, il choisit la limite correspondante. Pour `MoonsightingCommittee`, un ajustement saisonnier dédié est utilisé; le traitement spécial d'un septième de nuit est activé dans le code uniquement aux latitudes nord supérieures ou égales à 55° (le test ne porte pas sur la valeur absolue de la latitude).

### 4.4 Dhuhr

Dhuhr part du transit solaire corrigé, auquel s'ajoutent l'ajustement propre à la méthode et la correction manuelle. Le moteur arrondit ensuite Dhuhr vers la minute supérieure (`Rounding.Up`) afin que l'heure publiée ne soit pas antérieure à l'instant calculé.

### 4.5 Maghrib

Par défaut, Maghrib est basé sur le coucher solaire puis sur les ajustements de méthode et de l'utilisateur. Une méthode avec `maghribAngle` peut décaler ce repère; le code de `PrayerTimes.ts` n'accepte l'heure angulaire que si elle est après le coucher et avant Isha. Dans les méthodes actuelles, Tehran est le profil qui paramètre cet angle.

### 4.6 Corrections et arrondis

Les corrections manuelles de `PrayerOffsets` sont exprimées en minutes et s'appliquent individuellement à Fajr, lever, Dhuhr, Asr, Maghrib et Isha. Pour chaque prière, le moteur additionne la correction utilisateur à l'ajustement de méthode avant l'arrondi final.

- Les valeurs nominales sont arrondies selon la politique de la méthode, généralement à la minute la plus proche.
- Dhuhr est toujours arrondi vers le haut.
- Les corrections sont des décalages de présentation/calcul, pas une modification de la position solaire ou du fuseau.
- Chourouq possède son propre champ d'offset car il est un repère astronomique et un élément de calendrier, même s'il n'est pas une prière obligatoire.

---

## 5. Hautes latitudes et cercle polaire

Les angles Fajr et Isha peuvent ne pas être franchis pendant certaines saisons. Le paramètre `highLatitudeRule` définit alors quelle fraction de la nuit est disponible de chaque côté :

| Clé | Règle dans le moteur | Fraction appliquée à Fajr et Isha |
|---|---|---:|
| `middleofthenight` | Middle of the Night | 1/2 de la nuit |
| `seventhofthenight` | Seventh of the Night | 1/7 de la nuit |
| `twilightangle` | Twilight Angle | angle correspondant divisé par 60 |

La politique `polarCircleResolution` intervient quand lever/coucher sont inexistants :

- **`AqrabBalad`** : commence à une latitude moins extrême de 0,5° et peut la réduire par pas de 0,5° tant que la latitude de recherche reste dans la zone de sécurité définie à 65°; la longitude reste celle du lieu. Si aucun événement valide n'est trouvé dans cette plage, le moteur revient à la géométrie initiale, qui peut rester invalide. C'est une approximation géométrique, pas une table locale.
- **`AqrabYaum`** : cherche un jour voisin où lever et coucher sont calculables et réutilise cette géométrie journalière.
- **`Unresolved`** : ne substitue pas un jour ou une latitude voisine; les résultats non calculables peuvent rester invalides.

Le réglage de hautes latitudes et la résolution du cercle polaire sont deux mécanismes différents : le premier borne principalement Fajr/Isha à partir de la nuit; le second cherche une géométrie de lever/coucher calculable.

---

## 6. Sémantique des prières, état courant et repères nocturnes

### 6.1 Cinq prières et Chourouq

Le résumé comporte cinq prières obligatoires : Fajr, Dhuhr, Asr, Maghrib et Isha. Le lever du Soleil, appelé Chourouq dans l'interface française, est un repère astronomique séparé :

- `PrayerItem.isObligatory` est faux pour `sunrise`.
- `nextObligatory` saute Chourouq et choisit la prochaine des cinq prières.
- L'indicateur générique `nextPrayer` peut, lui, désigner Chourouq, car celui-ci reste un événement ordonné entre Fajr et Dhuhr.
- Les notifications de lever sont configurables séparément; leur présence ne fait pas de Chourouq une prière obligatoire.

La différence entre `nextPrayer` et `nextObligatory` est intentionnelle et doit être conservée dans les écrans, widgets et notifications.

### 6.2 Prière courante, suivante et vendredi

Le moteur compare l'instant courant aux instants calculés et détermine l'événement précédent et le suivant. Après Isha, le service calcule le Fajr du jour suivant et marque `nextIsTomorrow`. La prière précédente avant le Fajr du jour est recherchée dans Isha de la veille.

Le vendredi, le service peut afficher Dhuhr sous le nom localisé de Joumou'a (`jumuahOnFriday`, activé par défaut). Cela ne crée pas une sixième prière et ne modifie pas l'heure calculée de Dhuhr : c'est un choix de libellé et de sémantique d'affichage.

Le compte à rebours utilise la différence exacte entre instants. Sous une minute, il est affiché en secondes; au-delà, les minutes sont arrondies au-dessus pour éviter un affichage « 0 min » juste avant l'événement.

### 6.3 Milieu de la nuit et dernier tiers

`SunnahTimes` calcule la nuit entre le Maghrib du jour et le Fajr suivant :

```text
durée de nuit = Fajr(jour suivant) − Maghrib(jour courant)
milieu       = Maghrib + 1/2 × durée de nuit
dernier tiers = Maghrib + 2/3 × durée de nuit
```

Ces instants sont des repères nocturnes calculés, et non des prières obligatoires. Ils sont transmis séparément dans `PrayerSummary`.

---

## 7. Calendrier grégorien de l'application

### 7.1 Date civile du lieu

`CalendarCard` transforme `initialDate` en jour civil dans le fuseau de la localisation, puis conserve une date ancrée à midi local. Les navigations par jour, par semaine et par mois avancent dans des composantes calendaires, plutôt que d'ajouter aveuglément 86 400 000 ms à un instant local.

Tant que l'utilisateur consulte le jour courant, la carte suit les changements de jour civil de la localisation et les changements de fuseau. Dès qu'une date est choisie manuellement, le rafraîchissement de `initialDate` ne remplace plus cette sélection; l'action « aujourd'hui » réactive explicitement le suivi automatique.

Le calendrier expose :

- navigation quotidienne et retour à « aujourd'hui »;
- bande de sept jours autour de la date sélectionnée;
- numéro de semaine ISO-8601;
- vues semaine, mois et année;
- événements hégiriens associés à chaque date;
- tableau des horaires de prière par date dans `PrayerTimesList`.

La vue hebdomadaire des horaires commence le lundi. Le jour de semaine est calculé depuis la date grégorienne civile du lieu; le vendredi peut recevoir le libellé Joumou'a dans les horaires.

### 7.2 Localisation de l'interface

Les libellés grégoriens et les jours de semaine de `CalendarCard` sont définis en français, anglais et arabe. Les nombres arabes peuvent être convertis via les helpers d'i18n. Le choix de langue affecte le texte et la direction d'écriture; il ne change pas le jour civil sélectionné ni les instants de prière.

La carte du verset du jour reçoit le jour civil de la localisation comme date de référence. `getVerseOfTheDay(...)` calcule le numéro ordinal à partir des composantes calendaires, sans diviser une durée locale par 24 heures; un changement DST ne peut donc pas décaler la sélection d'un jour. La date de référence est rafraîchie au changement du jour du lieu, tandis que le widget qui appelle le service sans date explicite conserve le jour civil de l'appareil.

---

## 8. Calendrier hégirien : génération, réglages et vérification

### 8.1 Source locale : moteur astronomique inspiré d'Oumm al-Qura

`formatHijriUmmAlQura(...)` commence par extraire la date grégorienne du lieu, applique `hijriAdjustment`, puis normalise la date civile ajustée à midi UTC. Le calcul local principal est `getAstronomicalHijriDate(...)` dans `hijriUmmAlQura.ts`.

Le moteur :

1. choisit une année d'ancrage de Mouharram dans `YEAR_ANCHORS`;
2. démarre au premier jour hégirien ancré;
3. évalue successivement la durée de chaque mois à 29 ou 30 jours;
4. affecte jour, mois et année hégiriens à la date demandée;
5. met en cache en mémoire le critère calculé pour les débuts de mois consultés.

Les ancres codées vont de l'année 1440 H à 1455 H, avec les dates grégoriennes suivantes :

| Année H | 1 Mouharram (ancre grégorienne) | Année H | 1 Mouharram (ancre grégorienne) |
|---:|---|---:|---|
| 1440 | 2018-09-11 | 1448 | 2026-06-16 |
| 1441 | 2019-08-31 | 1449 | 2027-06-06 |
| 1442 | 2020-08-20 | 1450 | 2028-05-25 |
| 1443 | 2021-08-09 | 1451 | 2029-05-14 |
| 1444 | 2022-07-30 | 1452 | 2030-05-04 |
| 1445 | 2023-07-19 | 1453 | 2031-04-23 |
| 1446 | 2024-07-07 | 1454 | 2032-04-11 |
| 1447 | 2025-06-26 | 1455 | 2033-03-31 |

Ces dates sont des ancres de départ du calcul embarqué; elles ne signifient pas que chaque jour futur est une entrée d'un calendrier officiel livré avec l'application.

### 8.2 Critère de durée des mois dans le calcul local

`checkMeccaUmmAlQuraCriterion(...)` évalue le 29e jour estimé à La Mecque et applique ces deux conditions :

1. la conjonction géocentrique la plus proche recherchée par `Astronomy.SearchMoonPhase(0, ...)` est antérieure au coucher solaire du 29e jour;
2. le coucher lunaire calculé à La Mecque a lieu après le coucher solaire.

Si les deux sont vraies, le mois est fixé à 29 jours; sinon, à 30 jours. L'observateur utilise les coordonnées centralisées de la Kaaba dans `src/lib/compass/qiblaMath.ts`, y compris l'altitude définie par le projet.

> **Important** — Ce critère et ses ancres constituent une approximation logicielle présentée comme une estimation astronomique UAQ. Ils ne constituent pas une observation visuelle du croissant, une publication quotidienne de KACST, ni une annonce de début de mois par une autorité religieuse. Les usages religieux qui exigent un calendrier déterminé doivent suivre l'autorité choisie par l'utilisateur.

### 8.3 Ajustement hégirien manuel

Le réglage `hijriAdjustment` décale la date grégorienne d'un nombre entier de jours avant le calcul du jour hégirien. Le réglage proposé est compris entre −2 et +2 jours; `0` signifie qu'aucun décalage manuel n'est appliqué.

Le même décalage est transmis à plusieurs surfaces : pill de date, calendrier, notifications, widgets et vues lunaires. Les composants qui présentent une vérification en ligne peuvent appliquer une priorité spécifique décrite ci-dessous. La convention de signe doit rester cohérente : un nombre positif avance la date grégorienne utilisée pour obtenir le jour hégirien.

### 8.4 Vérification facultative via Aladhan (`calendarMethod=UAQ`)

`fetchOnlineUmmAlQuraVerification(...)` interroge successivement jusqu'à trois bases Aladhan (`api.aladhan.com`, `api2.aladhan.com`, `api3.aladhan.com`) avec le chemin de conversion grégorien-vers-hégirien et le paramètre `calendarMethod=UAQ`.

- Délai réseau par miroir : 4,5 secondes.
- Le cache local `AsyncStorage` est considéré frais pendant 6 heures.
- Après un échec récent, les nouvelles tentatives sont limitées pendant 15 minutes.
- La réponse conserve la date renvoyée, le décalage calculé par rapport au moteur local, un statut et les fêtes que l'API fournit.
- La prochaine fête est recherchée par balayage des 60 jours grégoriens suivants.
- Si le réseau est indisponible, le service privilégie le cache, puis renvoie la référence locale.

La date envoyée à l'API est formée avec les accesseurs locaux de `Date` (`getDate()`, `getMonth()`, `getFullYear()`), et non avec les composantes extraites explicitement du fuseau de la localisation. Un `Date` ancré à midi dans un fuseau éloigné du fuseau système peut donc être envoyé comme le jour voisin. De plus, la référence locale de comparaison reçoit directement `targetDate` et normalise ses composantes UTC; près d'un changement de jour entre UTC et le fuseau cible, la référence comparée peut elle aussi porter sur un jour différent. Le cache est une entrée unique, pas une table indexée par jour cible : une entrée fraîche de moins de six heures peut être renvoyée pour une autre `targetDate`. Le décalage est exact en jours lorsque année et mois correspondent; si seul l'année correspond mais que le mois diffère, le code l'approxime à +1 ou −1; si l'année diffère, il laisse le décalage à 0.

La carte de vérification saoudienne charge ce résultat et, lorsque l'utilisateur n'a pas choisi de décalage manuel, peut utiliser `offsetFromAstro` pour la date affichée. Cela ne transforme pas les autres vues en flux API : `formatHijriUmmAlQura` utilise d'abord le moteur local, puis son repli `Intl`.

Le service dépend d'une API externe et d'un cache local; il n'est pas une réplication garantie en temps réel d'une base institutionnelle. L'appellation « calendrier officiel » dans un contexte de source/API doit être comprise comme le calendrier renvoyé par le paramètre Aladhan `UAQ`, pas comme une preuve de décret ou d'annonce religieuse.

### 8.5 Replis et plage de confiance

Dans `formatHijriUmmAlQura(...)`, si le moteur local lève une erreur, le code tente `Intl.DateTimeFormat` avec l'extension `islamic-umalqura`. Ce repli reçoit l'instant normalisé à midi UTC et un `timeZone` éventuel; dans les fuseaux très à l'est, l'Intl peut interpréter cet instant comme le jour local suivant. Si ce second recours échoue également, la fonction renvoie actuellement une date de secours codée en dur (`13 Rabia ath-Thani 1448 AH`). Cette valeur n'est pas recalculée et ne doit pas être interprétée comme la date courante.

`getAstronomicalHijriDate(...)` contient des ancres à partir de 1440 H et une garde de parcours jusqu'à 1460 H. Pour une date antérieure à la première ancre, l'algorithme courant peut la rabattre sur le jour 1 de 1440 H; au-delà de la garde, il renvoie un 1 Mouharram de l'année suivant la limite de parcours. Ces résultats ne sont pas valides comme conversions historiques ou futures. Ils ne doivent pas être considérés comme une plage officiellement certifiée par le seul fait que la fonction accepte un objet `Date`.

---

## 9. Consommateurs et cohérence entre écrans

### 9.1 Écrans

- `PrayerHeroCard` consomme le résumé courant, le compte à rebours et le prochain événement.
- `PrayerTimesList` affiche les événements de la journée et calcule les vues semaine/mois/année.
- `CalendarCard` couple chaque date grégorienne sélectionnée à une date hégirienne calculée.
- Les cartes de concordance, la vue lunaire et la carte saoudienne peuvent présenter des détails ou une vérification complémentaires.

Le formatage des heures doit toujours recevoir le fuseau IANA et l'offset de secours du lieu lorsque ces informations sont disponibles. La langue n'est pas un substitut au fuseau horaire.

### 9.2 Notifications

`prayerNotifications.ts` planifie les événements à partir des résultats de `getPrayerTimesForLocation(...)` et des réglages de notification. Le calendrier de planification transmet le fuseau, l'offset de secours et la correction hégirienne pour les libellés. Les options sonores et les catégories de notification n'altèrent pas les instants astronomiques.

Chourouq, milieu de la nuit et dernier tiers ont une sémantique de rappel distincte des cinq prières. L'absence d'un adhan pour un événement de ce type ne signifie pas que le calcul de l'heure a échoué.

### 9.3 Widgets

`refreshPrayerWidgetsTask.ts` calcule le résumé de prière et la date hégirienne à partir des mêmes réglages persistés, puis `syncPrayerWidget.ts` transmet le contenu aux widgets. Toute modification du format de résumé ou du fuseau doit donc être propagée à la fois aux composants React Native et à la synchronisation native. Si le fuseau requis est absent ou invalide, les chemins de synchronisation interactif, paramètres et arrière-plan appellent le module natif pour remplacer immédiatement la charge utile par un marqueur d'indisponibilité. Les fournisseurs de tous les widgets affichent alors une carte temporaire localisée au lieu de leurs données mémorisées; la publication d'une charge utile valide restaure automatiquement chaque disposition habituelle.

---

## 10. Vérifications et tests de cohérence

Les contrôles suivants existent dans le dépôt et peuvent être exécutés depuis la racine du projet :

```powershell
npm run typecheck
npm run audit:astronomy
npx tsx --tsconfig scripts/audit/tsconfig.json scripts/audit/audit.ts --no-sources --tsc
```

Le banc d'audit astronomique valide les éléments de calcul inclus dans son périmètre; il ne remplace pas des tests de bout en bout de chaque écran et fuseau. L'audit d'intégration couvre notamment :

- cohérence géométrique lever/coucher avec le seuil solaire conventionnel;
- cohérence de Dhuhr avec le transit méridien;
- relation d'ordre Asr Shafi'i/Hanafi;
- absence de résultats non finis dans des cas de hautes latitudes;
- correspondance entre les profils et les horaires générés;
- conversion des jours locaux en présence de plusieurs fuseaux et de DST;
- stabilité d'horaires lorsque le fuseau IANA est fourni malgré un offset de secours différent.

Le contrôle `E10` de `scripts/audit/audit.ts` utilise Paris, Tokyo et New York pour éprouver des transitions/décalages caractéristiques. Il faut ajouter des cas ciblés avant de conclure à l'exhaustivité, en particulier : longitude proche de ±180°, appareil situé de l'autre côté de la ligne de changement de date, fuseaux sans DST, transitions DST à minuit, dates précédant les ancres Hijri et dates futures au-delà de 1455/1460 H.

Pour une comparaison en ligne avec AlAdhan des horaires de prière, l'audit possède un mode `--online`; cette comparaison est facultative et dépend du réseau, de la méthode, des paramètres transmis et des hypothèses de l'API. Elle ne constitue pas un oracle universel.

---

## 11. Invariants de maintenance

Lors d'une évolution du calcul ou des écrans :

1. Garder la date civile, le fuseau et l'instant UTC explicitement distincts dans les signatures et commentaires.
2. Transmettre le fuseau de la localisation jusqu'au point d'affichage; utiliser l'offset seulement comme repli lorsque le fuseau n'est pas disponible.
3. Calculer le jour de semaine depuis la date civile du lieu, pas depuis le fuseau système par inadvertance.
4. Appliquer les changements de jour avec une opération de calendrier local plutôt qu'une addition constante de 24 heures.
5. Préserver la distinction entre `nextPrayer` et `nextObligatory`; Chourouq n'est pas une sixième prière.
6. Ne pas mélanger angles de crépuscule, madhhab, méthode régionale et offsets : ce sont des paramètres différents.
7. Garder synchronisés `CalculationMethod.ts` et les descriptions/tableaux de `settingsService.ts`.
8. Afficher l'indisponibilité ou la provenance en cas de repli; ne pas présenter une valeur de secours comme une donnée officielle confirmée.
9. Séparer explicitement le résultat local Hijri, la vérification API, l'ajustement manuel et la décision religieuse locale.
10. Rejouer les audits après tout changement aux calculs, dates, notifications, widgets ou paramètres.

---

## 12. Limites fonctionnelles à ne pas masquer

- Les horaires dépendent de la méthode et des corrections choisies; deux calendriers peuvent donc différer sans que l'un des moteurs soit cassé.
- Le seuil −0,8333° est conventionnel et ne modélise pas un horizon local mesuré.
- Le moteur embarqué des prières n'utilise pas directement l'altitude du lieu ni une mesure météo pour corriger la réfraction.
- Une résolution de hautes latitudes fournit une convention de substitution; elle ne rend pas les événements solaires réellement présents lorsque le Soleil ne se couche/relève pas.
- Le calendrier hégirien local suit des ancres et un critère astronomique simplifié; les annonces de début de mois et fêtes restent du ressort des autorités suivies localement.
- L'API Aladhan et son cache sont des dépendances de vérification en ligne, non une condition de fonctionnement du calcul local.
- Les replis ne doivent pas être confondus : offset de fuseau, valeur `Intl` Hijri, cache réseau et date de secours fixe ont des niveaux de confiance différents.
- La documentation et les libellés doivent éviter les termes « exact absolu », « observé » ou « officiel » lorsqu'il s'agit d'un résultat calculé, d'une convention ou d'une réponse d'API tierce.

---

## 13. Glossaire

| Terme | Sens dans l'application |
|---|---|
| **Instant** | Point absolu dans le temps représenté par un objet JavaScript `Date`. |
| **Date civile locale** | Année, mois, jour et heure murale dans le fuseau du lieu observé. |
| **Transit / zawal** | Passage du Soleil au méridien local; base temporelle de Dhuhr. |
| **Dépression solaire** | Angle du Soleil sous l'horizon utilisé notamment pour Fajr et Isha. |
| **Chourouq** | Lever du Soleil; repère astronomique, distinct des prières obligatoires. |
| **Madhhab** | Paramètre de longueur d'ombre qui définit le calcul d'Asr dans cette implémentation. |
| **Règle de haute latitude** | Fraction de nuit utilisée pour borner les angles de Fajr/Isha difficiles à obtenir. |
| **Aqrab Balad / Aqrab Yaum** | Stratégies de substitution géométrique quand le calcul polaire n'a pas d'événement solaire valide. |
| **Ancre Hijri** | Date grégorienne codée pour commencer le premier mois d'une année hégirienne. |
| **Ajustement Hijri** | Décalage entier de jours demandé manuellement par l'utilisateur. |
| **DST** | Changement saisonnier de décalage civil (heure d'été/hiver), dépendant du fuseau et de la date. |
