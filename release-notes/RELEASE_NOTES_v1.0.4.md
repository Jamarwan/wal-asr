# 🌟 Wal-Asr v1.0.4 · Calculateur de Zakat al-Maal & Perfectionnement du Lecteur Coranique

Introduction majeure du Calculateur de Zakat al-Maal certifié conforme au Fiqh avec cours en direct des métaux précieux et devises mondiales, synchronisation temps réel des récitateurs du Saint Coran, et ajout d'un sélecteur rapide de mode de thème.

---

### 💰 Calculateur de Zakat al-Maal Certifié Fiqh & Cours en Direct
- **Double Nissâb Canonique** :
  - **Nissâb Or (85g)** d'or pur : seuil de référence recommandé pour la monnaie contemporaine et l'épargne.
  - **Nissâb Argent (595g)** d'argent pur : seuil traditionnel le plus favorable aux pauvres et ayants droit.
- **Cotations en Temps Réel Mondiales** :
  - Interrogation en direct des cours spot internationaux de l'or pur 24 carats (`XAU`) et de l'argent (`XAG`) via **Gold-API**.
  - Taux de change mondiaux en continu via **ExchangeRate-API** couvrant l'ensemble des monnaies (XOF, XAF, GNF, MRU, MAD, DZD, TND, SAR, AED, EUR, USD, etc.).
- **Architecture Hors-Ligne (Offline-First)** :
  - Mise en cache locale persistante (`AsyncStorage`) des derniers cours certifiés pour garantir un calcul fonctionnel à tout moment, même en l'absence de réseau.
  - Bouton circulaire de rafraîchissement instantané à la demande.
- **Ajustement Manuel Personnalisé** :
  - Option permettant à l'utilisateur de renseigner directement ses propres cours de l'or et de l'argent par gramme avec interface épurée sur une seule ligne.
- **Conversion Universelle des Carats d'Or** :
  - Prise en charge automatique de tous les titrages : 24K (100% pur), 22K (91,7%), 21K (87,5%) et 18K (75%) avec calcul instantané de la masse nette équivalente en or pur 24 carats.
- **Évaluation Patrimoniale Complète** :
  - Remplissage structuré : métaux précieux, espèces disponibles (cash en main), comptes bancaires & livrets d'épargne, créances recouvrables, stocks commerciaux destinés à la vente, actions, cryptomonnaies et déduction du passif immédiat (dettes court terme et factures échues).
- **Bilan Officiel & Partage** :
  - Carte grand format à bordure Or 7-stops, badge d'éligibilité légale, rappel canonique de la règle du Hawl (année lunaire de 354 jours), et partage du rapport complet.
- **Méditation Spirituelle & Audio Coranique** :
  - Verset sacré de la Zakat (Sourate Al-Baqarah, 2:43) en calligraphie sacrée KFGQPC Hafs, traductions et récitation audio dédiée par Cheikh Mishary Rashid Alafasy.
- **Localisation Intégrale en Langue Arabe (RTL)** :
  - Appellations arabes officielles de toutes les devises dans les pastilles de sélection (`فرنك سيفا (XOF)`, `فرنك غيني (GNF)`, `أوقية موريتانية (MRU)`, `درهم مغربي (MAD)`, `ريال سعودي (SAR)`, `يورو (€)`, `دولار ($)`, etc.).
  - Symboles monétaires arabes dédiés (`سيفا`, `د.م`, `د.ج`, `ر.س`, etc.) intégrés aux affichages de montants et ruban horizontal avec défilement de droite à gauche.

---

### 📖 Perfectionnement du Saint Coran & Récitateurs en Temps Réel
- **Synchronisation Instantanée du Récitateur** :
  - Le changement de récitateur dans le catalogue officiel (Mishary Alafasy, Abdulbasit Abdussamad, Mahmoud Khalil Al-Husary, Saad Al-Ghamdi, Maher Al-Muaiqly, etc.) met immédiatement à jour le moteur de lecture audio sans désynchronisation.
- **Fluidité de Navigation & Lecture Verset par Verset** :
  - Amélioration de la réactivité lors du défilement des sourates et de la reprise de lecture.

---

### 🎨 Ergonomie, Menus Flottants & Navigation
- **Accès Direct depuis la Barre Flottante** :
  - Intégration de l'icône calculatrice dans le bandeau de raccourcis inférieur, avec surbrillance dorée et fermeture par re-clic calquée sur le comportement de la boussole Qibla.
- **Sélecteur Rapide de Mode de Thème** :
  - Ajout dans l'en-tête des paramètres d'un bouton circulaire sobre permettant d'alterner en un clic entre le mode Automatique (système), Clair et Sombre.

---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `1.0.4` (Code `5`).
- **Synchronisation dynamique intégrale** : Alignement strict dans `app.json`, `package.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé avec 0 erreur.
- **Distribution** : Prise en charge native d'Obtainium et des Releases GitHub.

---

### 📦 Informations sur l'exécutable
| Propriété | Spécification Officielle |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.4` (Code `5`) |
| **Plateforme** | Android 7.0+ (Nougat, API 24) jusqu'à Android 15/16 (API 36) |
| **Architecture** | `arm64-v8a` & universelle |
| **Écosystème** | React Native, Expo, Hermes V8, Android Native NDK |
| **Confidentialité** | 100% Autonome · 0 traqueur · 0 publicité · Données chiffrées en local |
| **Licence** | GNU GPLv3 — Logiciel Libre Liturgique & Astronomique |
