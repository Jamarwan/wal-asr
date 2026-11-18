# Wal-Asr v1.4.5 · Navigation directe depuis l'accueil et cartes de calendrier harmonisées

Deux améliorations de l'interface : les cartes Soleil et Lune de l'accueil mènent directement à la section concernée, et les cartes Grégorien / Hégirien du calendrier ont toujours la même hauteur.

### Accueil : accès direct aux sections
- **Carte Soleil** : un appui ouvre l'onglet des prières et fait défiler jusqu'à la carte **Crépuscules** (aube et soir : civil, nautique, astronomique), au lieu d'arriver en haut de l'onglet.
- **Carte Lune** : un appui ouvre l'onglet Lune et fait défiler jusqu'à la carte **Phases du cycle**.
- La section s'affiche sous la barre flottante des onglets. Toute navigation ordinaire (barre d'onglets) continue d'ouvrir les onglets en haut, comme avant.

### Calendrier
- **Cartes Solaire / Grégorien et Lunaire / Hégirien** : les deux cartes ont désormais la même hauteur, quelle que soit la longueur du nom du mois hégirien (par exemple « Joumada ath-Thania »). Le mois et l'année sont affichés sur deux lignes fixes dans chaque carte, en français, en anglais et en arabe; la police se réduit légèrement si un nom est très long.
- Le contour doré et le fond des deux cartes occupent toute la hauteur disponible, sans vide sous la carte la plus courte.

### Version et validation
- Version `1.4.5`, code Android `48`.
- Validation à effectuer : `npx tsc --noEmit`, puis essai des deux cartes de l'accueil en français et en arabe.
- La publication du tag déclenche le workflow GitHub de compilation et de distribution; son résultat sera vérifié après le push.

### Informations sur l'exécutable
| Propriété | Valeur |
|---|---|
| Fichier | `walasr.apk` |
| Version | `1.4.5` (code `48`) |
| Système requis | Android 7.0+ (API 24+) |
| Architecture | `arm64-v8a` |
| Licence | GNU GPLv3 |
