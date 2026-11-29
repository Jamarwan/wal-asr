<div align="center">

<img src="assets/01_walasr.png" width="112" alt="Icône de Wal-Asr" />
<br><br>
<img src="assets/walasr-logo-petrol-header.png" width="320" alt="Logo Wal-Asr bleu pétrole" />

**Un compagnon islamique qui réunit horaires de prière, lecture du St Coran et outils d'observation du ciel, avec les règles du fiqh et les références coraniques qui les fondent.**

[![Android](https://img.shields.io/badge/Android-APK-3DDC84?logo=android&logoColor=white)](https://github.com/Jamarwan/wal-asr/releases/latest)
[![React Native](https://img.shields.io/badge/React_Native-0.83-61DAFB?logo=react&logoColor=black)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo_SDK-55-000020?logo=expo&logoColor=white)](https://expo.dev/)
[![Licence](https://img.shields.io/badge/Licence-GPLv3-0F4D44)](LICENSE.md)

[Télécharger l'APK](https://github.com/Jamarwan/wal-asr/releases/latest/download/walasr.apk) ·
[Toutes les versions](https://github.com/Jamarwan/wal-asr/releases) ·
[Site web](https://wal-asr-site.vercel.app/) ·
[English](README.en.md) · [العربية](README.ar.md)

<a href="https://apps.obtainium.imranr.dev/redirect?r=obtainium://app/%7B%22id%22%3A%22com.walasr.app%22%2C%22url%22%3A%22https%3A%2F%2Fgithub.com%2FJamarwan%2Fwal-asr%22%2C%22author%22%3A%22Jamarwan%22%2C%22name%22%3A%22Wal-Asr%22%7D"><img src="assets/badges/obtainium.png" height="38" alt="Installer Wal-Asr avec Obtainium" /></a>

</div>

---

## Présentation

Wal-Asr est une application Android en français, anglais et arabe. Elle rassemble des outils pratiques pour la prière et la lecture du St Coran, ainsi que des informations astronomiques et météorologiques. L'interface prend en charge les thèmes clair et sombre, ainsi que l'affichage de droite à gauche.

## Fonctionnalités

- **Horaires de prière** : calcul selon plusieurs méthodes, choix du madhhab pour l'Asr, règles pour les hautes latitudes et les régions polaires, et ajustements individuels par prière.
- **Qibla** : relèvement géodésique WGS 84 vers la Kaaba et boussole utilisant les capteurs de l'appareil lorsqu'ils sont disponibles.
- **St Coran** : texte des 114 sourates, suivi de lecture, favoris, khatma, tafsir et récitations audio. Le catalogue audio comprend des récitations en Hafs ainsi qu'en Warsh.
- **Calendrier hégirien** : dates et outils associés au calendrier islamique.
- **Outils astronomiques** : positions et éphémérides du Soleil et de la Lune, réfraction atmosphérique, conditions du ciel observable, phases lunaires et outils liés au Ta'āmud (passage du Soleil au zénith de la Kaaba).
- **Observation du croissant** : rapports détaillant les paramètres géométriques de la Lune et les critères de visibilité.
- **Météo et environnement** : conditions actuelles et prévisions, affichage des températures en °C ou °F, imagerie satellitaire en ligne et estimations liées aux marées.
- **Zakat al-Maal** : calculateur avec cours de l'or, de l'argent et taux de change récupérés en ligne.
- **Rappels et écran de veille** : notifications de prière, affichage permanent (AOD) et huit widgets Android natifs.
- **Personnalisation** : langues française, anglaise et arabe, thèmes et options d'affichage.

## Calculs, précision et pédagogie

- **Des paramètres visibles et réglables** : la méthode de calcul des prières, le madhhab de l'Asr, les règles de hautes latitudes et les ajustements par prière permettent d'adapter les horaires à différentes conventions. Ces choix peuvent produire des horaires différents ; sélectionnez ceux qui correspondent à vos références locales.
- **Des modèles astronomiques explicités** : les outils présentent notamment les corrections de réfraction de Bennett (1982) et la masse d'air optique de Kasten–Young (1989). Le calcul de la Qibla utilise un relèvement géodésique WGS 84 vers les coordonnées de la Kaaba.
- **Une estimation du Hilal décomposée** : les rapports exposent des éléments comme la conjonction, l'âge, la hauteur, l'élongation et le décalage entre les couchers, ainsi que les critères de Danjon et la zone du modèle d'Odeh (2004). Il s'agit d'une estimation astronomique, pas d'une confirmation d'observation visuelle.
- **Une approche explicative** : les vues de concordance Astronomie–Fiqh mettent en regard la méthode configurée, les paramètres astronomiques et les horaires calculés, afin d'aider à comprendre l'origine des écarts. Des études et guides complémentaires sont disponibles plus bas.

## Aperçus

<div align="center">

| Accueil | Prières | Calendrier | Météo |
| :---: | :---: | :---: | :---: |
| <img src="assets/screenshots/sc_fr/sc_1.png" width="180" alt="Écran d'accueil" /> | <img src="assets/screenshots/sc_fr/sc_2.png" width="180" alt="Horaires de prière" /> | <img src="assets/screenshots/sc_fr/sc_3.png" width="180" alt="Calendrier hégirien" /> | <img src="assets/screenshots/sc_fr/sc_4.png" width="180" alt="Météo" /> |

| St Coran | Thème bordeaux | Thème café | Mode sombre |
| :---: | :---: | :---: | :---: |
| <img src="assets/screenshots/sc_fr/sc_5.png" width="180" alt="Lecture du St Coran" /> | <img src="assets/screenshots/sc_fr/sc_6.png" width="180" alt="Thème bordeaux" /> | <img src="assets/screenshots/sc_fr/sc_7.png" width="180" alt="Thème café" /> | <img src="assets/screenshots/sc_fr/sc_8.png" width="180" alt="Mode sombre" /> |

</div>

### Affichage permanent (AOD)

<table width="100%">
  <tr>
    <td width="60%" valign="middle">
      <p>L'AOD rassemble l'heure, la prochaine prière et des informations célestes dans un affichage assombri. Il propose également des niveaux de luminosité réduite et un déplacement périodique du contenu pour limiter le marquage de l'écran.</p>
    </td>
    <td width="40%" align="center" valign="middle">
      <img src="assets/screenshots/AOD/aod_1.png" width="240" alt="Affichage permanent AOD de Wal-Asr" />
    </td>
  </tr>
</table>

### Widgets Android

Les huit widgets proposent plusieurs formats pour consulter les horaires et la prochaine prière, la date hégirienne, un verset, ainsi que des tableaux de bord et des informations célestes. Leur actualisation dépend des mécanismes d'arrière-plan et des restrictions d'économie d'énergie d'Android.

<div align="center">
<img src="assets/screenshots/widgets/w_fr/sc_1_1.png" width="190" alt="Widget tableau de bord" />
<img src="assets/screenshots/widgets/w_fr/sc_1_2.png" width="190" alt="Aperçu de plusieurs widgets Android" />
<img src="assets/screenshots/widgets/w_fr/sc_1_3.png" width="190" alt="Widget d'horaires et météo" />
<img src="assets/screenshots/widgets/w_fr/sc_1_4.png" width="190" alt="Widget météo et prochaine prière" />
</div>

## Données et connexion

Les horaires de prière et plusieurs calculs astronomiques sont effectués sur l'appareil. La météo et ses prévisions reposent sur Open-Meteo ; la recherche de lieux, l'imagerie satellitaire, les cours utilisés par le calculateur de zakat et les récitations audio peuvent solliciter des services tiers en ligne. Ces contenus ne sont donc pas tous disponibles hors connexion. Les données affichées dépendent des sources et des modèles utilisés ; vérifiez la méthode de calcul et les références locales qui vous conviennent.

## Structure du projet

```text
App.tsx                         Point d'entrée et composition de l'application
src/
  components/                   Écrans, cartes et composants d'interface
  lib/                          Services métier, calculs, météo et astronomie
  quran/                        Catalogue, lecture, audio et tafsir
  notifications/                Notifications et rappels de prière
  widget/                       Synchronisation des données des widgets
  native/                       Ponts vers les modules natifs
  theme/                        Thèmes et système visuel
android/                        Application Android et widgets natifs Kotlin
assets/                         Illustrations, polices et ressources graphiques
scripts/                        Génération, vérifications et tâches de maintenance
docs/                           Documents et guides multilingues
```

## Développement

**Prérequis :** Node.js, npm et, pour exécuter ou compiler l'application, Android Studio avec le SDK Android configuré.

```bash
npm ci
npm run typecheck
npm run verify:quran
npx expo run:android
```

Les widgets et les intégrations Android utilisent du code natif : une compilation Android complète nécessite l'environnement Android configuré. Les autres scripts sont déclarés dans [package.json](package.json).

## Documents et contribution

- [Guide de conduite](CODE_OF_CONDUCT.md)
- **Documentation technique**
  - [Météo, couverture nuageuse et carte Terre/Terminateur](DOCUMENTATION_METEO_ET_CELESTE.md)
  - [Horaires de prière et calendriers](DOCUMENTATION_HORAIRES_PRIERE_ET_CALENDRIERS.md)
- [Documents de recherche en français](docs/fr/pdf/)
- [Documents de recherche en anglais](docs/en/pdf/)
- [Documents de recherche en arabe](docs/ar/pdf/)

## Licence

Le code source est distribué sous licence **GNU GPLv3** ; consultez [LICENSE.md](LICENSE.md) pour les conditions détaillées. La marque Wal-Asr et certains éléments de l'identité visuelle sont exclus de cette licence : leur statut est précisé dans le même document.
