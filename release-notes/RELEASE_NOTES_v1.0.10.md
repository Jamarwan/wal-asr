# 🌟 Wal-Asr v1.0.10 · Précision Cartographique, Dates Civiles & Finitions Multilingues

Perfectionnement des localisations linguistiques et temporelles : standardisation de la rose des vents arabe, immunité absolue des dates civiles face aux fuseaux horaires et harmonisation complète des précipitations.

---

### 🧭 Orientation, Rose des Vents & Cartographie
- **Nomenclature géographique arabe officielle** (`translations.ts`) :
  - Rétablissement rigoureux de l'abréviation de l'Est (**`ق`** pour *شرق*) distincte du Nord (**`ش`** pour *شمال*).
  - Élimination des abréviations doublonnées ou ambiguës : désignation exacte pour le Nord-Nord-Est (`ش.ش.ق`), Nord-Est (`ش.ق`), Est-Nord-Est (`ق.ش.ق`), Est-Sud-Est (`ق.ج.ق`), Sud-Est (`ج.ق`) et Sud-Sud-Est (`ج.ج.ق`).

### 📅 Gestion Temporelle & Robustesse Calendaire
- **Fiabilisation des dates cibles civiles** (`formatTargetShortDate`) :
  - Découpage direct de l'expression ISO `YYYY-MM-DD` préservant l'intégrité de la date civile sans interférence du fuseau horaire de l'appareil (suppression définitive du bug de recul d'un jour lors de l'évaluation UTC minuit).
  - Prise en charge du paramètre `utcOffsetMinutes` pour adapter dynamiquement l'affichage au fuseau horaire du lieu consulté (ex. La Mecque ou Dakar).

### ☀️ Météorologie & Multilingue
- **Unification intégrale des précipitations verglaçantes** (`getWeatherConditionDesc`) :
  - Harmonisation stricte de la pluie verglaçante sous *« Pluie fine verglaçante »* (FR), *« Light freezing rain »* (EN) et *« مطر خفيف متجمد »* (AR) sans aucun résidu de terme inadapté.
- **Orthographe arabe de l'Adhan** :
  - Rectification du libellé de l'onglet sonore en **`الأذان`** (*al-adhān*, Appel à la prière) avec hamza.

---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `1.0.10` (Code `11`).
- **Synchronisation dynamique intégrale** : Alignement dans `app.json`, `package.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé à 0 erreur.
- **Audit astronomique exhaustif** : 24 / 24 points de validation validés avec succès.
- **Distribution** : Prise en charge native d'Obtainium et des Releases GitHub avec attribution automatique du badge `Latest`.

---

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.10` (Code `11`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% Autonome, sans publicité, sans traçage |
