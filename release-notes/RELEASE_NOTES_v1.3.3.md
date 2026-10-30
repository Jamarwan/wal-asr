# Wal-Asr v1.3.3 - Onboarding plus fiable et coherent

Cette version fiabilise le premier lancement : les donnees choisies pendant l'onboarding sont enregistrees telles quelles et restent coherentes avec l'application.

---

### Onboarding
- Le mode GPS choisi n'est plus converti en emplacement manuel a l'etape Localisation : le suivi GPS reste actif apres le premier lancement.
- Une ville recherchee conserve son identite, son pays et son fuseau horaire, au lieu d'etre remplacee par un emplacement personnalise avec le fuseau du telephone.
- Le fuseau horaire des villes ou positions dont il est inconnu (resultats de recherche de secours, coordonnees saisies ou choisies sur la carte) est determine a partir des coordonnees lorsque le reseau est disponible.
- La saisie partielle ou invalide de coordonnees ne change plus le mode de localisation ; une erreur est affichee si elle est validee.
- Les coordonnees choisies sur la carte sont reportees dans les champs de saisie.
- Un refus de l'autorisation de localisation, ou une position indisponible, affiche maintenant un message clair.
- Un refus de l'autorisation de notifications est signale a l'utilisateur.
- Le nom de lieu obtenu apres coup n'est plus applique a un autre lieu choisi entre-temps.

---

### Version et validation
- Version `1.3.3` (code Android `36`).
- Validations executees : `npm test` (18 tests) et `tsc --noEmit`.
- La publication du tag `v1.3.3` declenche le workflow GitHub de compilation et de distribution.

### Informations sur l'executable
| Propriete | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.3.3` (code `36`) |
| **Systeme requis** | Android 7.0+ (Nougat) a Android 15/16 (API 24 a 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 - autonome, sans publicite ni tracage |
