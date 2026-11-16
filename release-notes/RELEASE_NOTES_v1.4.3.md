# Wal-Asr v1.4.3 · Ciel couvert réaliste, logo adaptatif et finitions arabes

Poursuite du travail de colorimétrie de la v1.4.2 pour le ciel couvert et le Soleil, adaptation automatique du logo à la luminosité de la bannière, et corrections d'affichage en arabe (RTL).

### Ciel couvert et Soleil
- **Ciel couvert** : la couverture nuageuse donne désormais un voile gris nacré quasi uniforme, sans voûte bleue ni dégradé marqué entre le haut et le bas du ciel.
- **Couches de nuages** : les bandes de la couverture continue s'estompent en haut et en bas; les bords nets et les rayures sombres disparaissent.
- **Nuages au crépuscule** : teintes des nuages plus claires et plus proches des couleurs du Soleil (gris-rose, pêche), sans rouge saturé à l'aube.
- **Soleil plus lumineux** : le disque et son halo restent bien visibles à travers une couverture nuageuse non orageuse. La pluie et la bruine continuent de l'atténuer.

### Logo Wal-Asr adaptatif
- Le logo de la bannière bascule automatiquement entre la version **crème** (ciel sombre, nuit, crépuscule) et la version **bleu pétrole** (ciel clair ou couvert), selon le contraste réel avec le fond. Valable en français, en anglais et en arabe.

### Arabe (RTL)
- **Séparateurs** : le point central « · », qui se confondait avec le chiffre arabe zéro (« ٠ »), est remplacé par un tiret « – » dans la carte de prière, la carte Soleil et Qibla, la météo, l'optique atmosphérique et la liste des horaires.
- **Carte de prière** : l'heure du dernier événement est isolée dans son sens de lecture; le nom latin n'est plus affiché à côté du nom arabe; le pourcentage s'affiche « ٢٦٪ ».

### Version et validation
- Version `1.4.3`, code Android `46`.
- Validation effectuée : `npx tsc --noEmit` sans erreur.
- La publication du tag déclenche le workflow GitHub de compilation et de distribution; son résultat sera vérifié après le push.

### Informations sur l'exécutable
| Propriété | Valeur |
|---|---|
| Fichier | `walasr.apk` |
| Version | `1.4.3` (code `46`) |
| Système requis | Android 7.0+ (API 24+) |
| Architecture | `arm64-v8a` |
| Licence | GNU GPLv3 |
