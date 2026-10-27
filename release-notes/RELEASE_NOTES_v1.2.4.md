# Wal-Asr v1.2.4 · Précision et fluidité lunaires

Une lecture plus claire des librations lunaires et des mises à jour astronomiques plus efficaces, sans sacrifier la précision des données en temps réel.

---

### 🌙 Observation lunaire
- Le badge de libration précise que jusqu’à 59 % de la surface lunaire peut être observée **au fil du temps** grâce aux librations; il ne présente plus cette valeur comme une fraction visible instantanément.
- Les métriques instantanées de la Lune continuent de se mettre à jour en temps réel.

### ⚙️ Fiabilité & performances
- Mise en cache bornée des événements lunaires et des dates de nouvelle Lune afin d’éviter de répéter les recherches astronomiques coûteuses à chaque rafraîchissement.
- Le cache des événements expire au prochain événement pertinent et se recalcule lorsque la Lune franchit l’horizon.
- La mémoire du cache est limitée afin de maîtriser son empreinte lors des changements de position.
- Les mesures du point de rosée et du sol sont maintenant présentées en cartes verticales lisibles; les libellés longs ne se chevauchent plus sur les petits écrans.

### 🛠️ Versioning & validation
- Version applicative : `1.2.4` (code Android `26`).
- Métadonnées synchronisées dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et l’affichage des réglages.
- Typecheck TypeScript validé (`npm run typecheck`).
- Audit astronomique validé : 24 contrôles réussis, aucun avertissement ni échec.
- APK release Android compilé et signé localement (`assembleRelease`).
- La publication du tag `v1.2.4` déclenche le workflow de distribution GitHub.

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.2.4` (code `26`) |
| **SHA-256** | `18EEE22DC03C1681F68B376B9093DD288C02825CC9C8B04E7F06619C2866C420` |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — autonome, sans publicité ni traçage |
