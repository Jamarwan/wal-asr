# 🌟 Wal-Asr v1.2.3 · Horaires locaux fiables

Des horaires locaux plus sûrs, des widgets qui signalent clairement les données indisponibles et une page d’accueil plus fluide et accessible.

---

### 🕌 Horaires de prière & calendriers
- En mode GPS, les horaires locaux ne sont affichés ou planifiés qu’après confirmation d’un fuseau horaire IANA cohérent avec la position.
- Les notifications et alarmes précédemment programmées sont annulées lorsque cette confirmation manque, afin d’éviter des rappels basés sur un ancien lieu.
- Les dates du calendrier et du verset quotidien suivent le jour civil de la localisation, y compris au changement d’heure.

### 📱 Widgets & notification permanente
- Les huit widgets Android remplacent maintenant les anciennes données par un message localisé lorsque le fuseau GPS n’est pas encore confirmé.
- La notification permanente est annulée dans cet état; les données valides restaurent les widgets dès que le fuseau est disponible.
- Les synchronisations depuis les réglages et le rafraîchissement en arrière-plan suivent la même règle.

### ✨ Confort, accessibilité & performances
- Le ciel de la page d’accueil se rafraîchit moins souvent et suspend ses mises à jour lorsque l’application est en arrière-plan.
- Amélioration de libellés accessibles, de traductions et de l’affichage des textes sur les cartes météo et les cartes de versets.

---

### 🛠️ Architecture, versioning & déploiement
- **Montée de version applicative** : version `1.2.3` (code Android `25`).
- **Version synchronisée** : `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et l’affichage de version des réglages.
- **Validation TypeScript** : `npm run typecheck`.
- **Validation Android** : compilation Kotlin de l’application.
- **Audits** : audit astronomique 24/24; audit d’intégration 39 OK, 0 avertissement, 0 échec et 4 contrôles ignorés; intégrité des 114 sourates et 6 236 versets confirmée.
- **Distribution** : le tag `v1.2.3` déclenche le workflow de build Android et de publication GitHub.

---

### 📦 Informations sur l'exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.2.3` (code `25`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% autonome, sans publicité, sans traçage |
