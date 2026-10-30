# Wal-Asr v1.3.2 - Croissant de la Sainte Kaaba plus rigoureux

Cette version fiabilise le calcul et la presentation de la visibilite du nouveau croissant (hilal) en mode Sainte Kaaba. Le mode local n'est pas modifie.

---

### Croissant en mode Sainte Kaaba
- Calcul unifie sur les coordonnees de la Kaaba et son altitude de 277 m.
- Meteo de La Mecque utilisee uniquement si elle est reelle et recente (moins de 2 h) ; jamais la meteo de la position locale. Sinon, elle est indiquee comme indisponible ou perimee et aucun ajustement atmospherique n'est applique.
- Actualisation de la meteo de La Mecque toutes les 15 minutes lorsque le mode Kaaba est ouvert.
- Ligne de provenance sous la carte du croissant : methode (Odeh), altitude, etat de la meteo et marge `V` du critere.
- Rapport du croissant propre a la Kaaba : lieu, altitude et fuseau de La Mecque, provenance du calcul et formulation prudente. Il s'agit d'une prevision de modele, pas d'une observation confirmee ni de la declaration officielle du mois.

### Qualite
- Tests automatises du calcul (site, altitude, meteo, rapport, dates historiques) executables avec `npm test`.

---

### Version et validation
- Version `1.3.2` (code Android `35`).
- Validations executees : `npm test` (18 tests) et `tsc --noEmit`.
- La publication du tag `v1.3.2` declenche le workflow GitHub de compilation et de distribution.

### Informations sur l'executable
| Propriete | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.3.2` (code `35`) |
| **Systeme requis** | Android 7.0+ (Nougat) a Android 15/16 (API 24 a 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 - autonome, sans publicite ni tracage |
