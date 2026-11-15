# Wal-Asr v1.4.2 · Colorimétrie réaliste de l'aube et du crépuscule

Ajustement et fidélisation de la colorimétrie du ciel lors des crépuscules et de l'aube sur l'ensemble des composants graphiques (bannière dynamique, carte céleste du méridien et widget Android).

### Expérience et fidélité visuelle
- **Dégradés du ciel à basse élévation solaire (1°, 0°, -3°, -6°, -12°)** : remplacement des teintes sombres et hyper-saturées par une palette douce, pastel et lumineuse (haut en bleu acier/azur doux, milieu en bleu pastel clair et lavande, horizon en pêche doré et rose poudré).
- **Luminosité matinale préservée** : élimination de l'effondrement prématuré vers le bleu nuit au lever du jour; le ciel conserve sa clarté diurne dès que le Soleil émerge à l'horizon.
- **Rendu naturel des nuages au crépuscule** : préservation du bleu zénithal et adoucissement des reflets crépusculaires sur les nuages (rose doux et ambre) sans virage violet/pourpre sombre.
- **Atténuation de la brume saharienne (Harmattan)** : plafonnement du réchauffement de l'horizon pour éviter les saturations rougeoyantes excessives.
- **Éclairage du relief et des dunes** : adoucissement de la courbe d'assombrissement (`DARK_POINTS`) pour maintenir le paysage baigné de lumière naturelle tant que le Soleil est à l'horizon.

### Version et validation
- Version `1.4.2`, code Android `45`.
- Validation effectuée : `npm run typecheck` et `npm test`.
- La publication du tag déclenche le workflow GitHub de compilation et de distribution; son résultat sera vérifié après le push.

### Informations sur l'exécutable
| Propriété | Valeur |
|---|---|
| Fichier | `walasr.apk` |
| Version | `1.4.2` (code `45`) |
| Système requis | Android 7.0+ (API 24+) |
| Architecture | `arm64-v8a` |
| Licence | GNU GPLv3 |
