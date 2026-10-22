# 🌟 Wal-Asr v1.0.8 · Module Zakat & Fiabilisation des Calculs

Refonte et fiabilisation complète du module Zakat al-Maal : nouveau parseur universel multi-langues, validation en temps réel des cours mondiaux des métaux précieux et respect rigoureux de la condition du Hawl.

---

### 🕌 Calculs Sacrés & Conformité Shar'i
- **Moteur de calcul et conformité Shar'i** (`zakatCalculator.ts`, `types.ts`) :
  - Séparation stricte entre le franchissement du Nissâb (`isNisabReached`) et l'exigibilité légale de la Zakat soumise au **Hawl** (`isHawlComplete` — une année lunaire complète de détention).
  - Validation unitaire des prix effectifs selon l'étalon sélectionné (or vs argent) et sécurisation des arrondis (`roundSafe`).

### 🪙 Économie & Cours Mondiaux en Direct
- **Fiabilisation des taux et cours mondiaux** (`zakatRatesService.ts`) :
  - Déduplication des requêtes concurrentes (`liveRatesRequest`).
  - Protection anti-course (les résultats en arrière-plan n'écrasent pas un état plus récent ou en direct).
  - Validation stricte des flux API or/argent/devises (fraîcheur maximale, bornes temporelles, valeurs positives et finies).
  - Snapshots immuables (`getRatesSnapshot()`) pour éviter les mutations d'état directes.

### 🎨 Expérience Visuelle, Ergonomie & Multilingue
- **Nouveau parseur multi-devises et multi-langues** (`parseZakatAmount.ts`) :
  - Support complet des chiffres arabes orientaux (`٠-٩`), persans (`۰-۹`), séparateurs décimaux (`٫`) et de milliers (`٬`, espaces, apostrophes).
  - Désambiguïsation intelligente des points/virgules selon la langue active (`fr`, `en`, `ar`).
  - Protection stricte contre les dépassements (`MAX_SAFE_INTEGER`), valeurs négatives ou formats corrompus.
- **Interface utilisateur et ergonomie** (`ZakatModal.tsx`) :
  - Intégration du parseur avec retour visuel immédiat en cas de montant invalide.
  - Ajout de la case à cocher explicite du **Hawl** (traduite en FR, EN, AR avec support RTL complet).
  - Badges d'état affinés : *« Saisie à vérifier »*, *« Cours Requis »*, *« Nissâb Atteint / Hawl requis »*, *« Hawl accompli »*, *« Sous le Nissâb »*.

---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `1.0.8` (Code `9`).
- **Synchronisation dynamique intégrale** : Alignement dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé à 0 erreur.
- **Distribution** : Prise en charge native d'Obtainium et des Releases GitHub.

---

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.8` (Code `9`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% Autonome, sans publicité, sans traçage |
