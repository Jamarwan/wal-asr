# 🌟 Wal-Asr v1.0.9 · Météorologie de Haute Précision & Cohérence Céleste

Perfectionnement du moteur météorologique et de l'observatoire céleste : résolution physique fine des précipitations, universalisation de la pluie fine, diagnostic optique des brumes de poussière et harmonisation toponymique sacrée.

---

### ☀️ Télémétrie Céleste & Physique Atmosphérique
- **Moteur météorologique & résolution physique fine** (`weatherService.ts`, `astronomyPhysics.ts`) :
  - **Résolution WMO horaire et courante** : Détection fiabilisée des précipitations réelles (`resolveCurrentWmo`, `resolveHourlyWmo`) avec élimination automatique des faux positifs convectifs d'orages sans pluie au sol.
  - **Harmonisation universelle « Pluie fine »** : Substitution de l'ancienne appellation restrictive « Bruine » par « Pluie fine » (FR), « Light rain » (EN) et « مطر خفيف » (AR), universellement adaptée aux zones tempérées, tropicales et désertiques.
  - **Couverture exhaustive des météores** : Prise en charge affinée de la neige (plages WMO 600–699), du verglas (511), de la brume sèche (721) et de la poussière en suspension (761).
  - **Diagnostic optique des poussières sahariennes & arabiques** : Détection des épisodes de brumes de sable (`Bouchée / Brume de sable` / « غبار عالق في الجو ») couplée aux concentrations d'aérosols CAMS et à la loi de Koschmieder, avec ajustement physique du score d'observation astronomique.
  - **Recalage dynamique du cache hors-ligne** : Glissement automatique des créneaux horaires sur l'heure murale locale courante lors de l'accès aux données en cache, actualisation dynamique du label « Auj. » et filtrage des jours révolus.

### 🕌 Sanctuaire Sacré & Respect Toponymique
- **Harmonisation toponymique de la Sainte Kaaba** (`KaabaObservatoryCard.tsx`, widgets & composants) :
  - Standardisation rigoureuse de la désignation respectueuse **« Ste Kaaba »** (Sainte Kaaba) sur l'ensemble de l'application et des widgets.
  - Suivi en temps réel des conditions atmosphériques et de l'observation céleste au zénith du Sanctuaire sacré de La Mecque.

### 🎨 Expérience Utilisateur, Widgets & Multilingue
- **Fluidité et cohérence multilingue** (`translations.ts`, `syncPrayerWidget.ts`) :
  - Harmonisation complète des libellés de transparence et des conditions météo en Français, Anglais et Arabe.
  - Optimisation des signatures et synchronisation instantanée du widget de prière Android.

---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `1.0.9` (Code `10`).
- **Synchronisation dynamique intégrale** : Alignement strict dans `app.json`, `package.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé à 0 erreur.
- **Audit astronomique exhaustif** : 24 / 24 points de validation validés avec succès.
- **Distribution** : Prise en charge native d'Obtainium et des Releases GitHub avec attribution automatique du badge `Latest`.

---

### 📦 Informations sur l'exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.9` (Code `10`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% Autonome, sans publicité, sans traçage |
