# 🌟 Wal-Asr v1.1.1 · Harmonisation Astrophysique Intégrale & Précision Optique

Mise à jour majeure de fiabilisation optique et astrophysique de Wal-Asr : harmonisation complète des modèles d'atmosphère, élimination des faux positifs de brume de sable, unification de la masse d'air stellaire et fiabilisation topologique des trajectoires célestes.

---

### 🌌 Télémétrie Céleste & Expérience Visuelle
- **Continuité topologique des trajectoires célestes** :
  - Découpage propre par sous-tracés SVG `MoveTo (M)` lors des passages au zénith ou au Nord pour éliminer tout trait parasite traversant l'écran.
  - Préservation stricte de l'ordre chronologique des éphémérides horaires sans tri artificiel destructeur.
- **Harmonisation de la masse d'air stellaire (Kasten & Young 1989)** :
  - Remplacement de la formule simplifiée d'élévation par le modèle astrophysique universel de Kasten & Young appliqué de bout en bout (du catalogue stellaire au rendu de l'extinction exponentielle).
  - Constante physique d'extinction de référence $\Delta m = 1.0857 \cdot (\tau_{\text{Rayleigh}} + \text{AOD}_{\text{ref}}) \cdot X$.
- **Rougissement lunaire et extinction asservis à l'AOD effectif** :
  - Intégration de la colonne d'aérosols effective (`computeEffectiveAod`) pour le rougissement physique du disque lunaire bas sur l'horizon ($1 - e^{-1.2 \cdot \max(\text{AOD},\,0.10) \cdot (X - 1) \cdot 0.8}$).
  - Source unique de repli atmosphérique (`DEFAULT_ATMOSPHERE`) évitant toute divergence de teinte en l'absence de réseau.
- **Seuil unifié de lever et coucher de la Lune** :
  - Alignement rigoureux sur l'immersion du limbe supérieur ($-0.259^\circ$, demi-diamètre apparent canonique) identique aux critères de `SearchRiseSet`.
  - Harmonisation complète entre la clarté nocturne de la bannière, la diffusion lunaire (`moonGlow`), le fondu (`moonFade`) et l'observation astronomique.

---

### 🌦️ Météorologie, Atmosphère & Indices d'Observation
- **Discrimination fine de la brume de sable et des météores d'Harmattan** :
  - La baisse de visibilité météorologique sous les 5 km due au brouillard ou à la pluie battante ne déclenche plus l'intitulé « Brume de sable ».
  - Qualification ciblée `isDustDominant` et `hasMineralAerosols` exigeant une charge réelle en particules minérales (AOD ou poussières de surface $\ge 60\,\mu\text{g/m}^3$).
  - Sous la pluie ou le brouillard humide, l'atmosphère est qualifiée fidèlement de « Ciel couvert » ou « Atténuée ».
- **Nébulosité effective globale (`getEffectiveCloudCover`)** :
  - Mutualisation du calcul de couverture nuageuse $\max(\text{totale}, \text{basse}, \text{moyenne}, \text{haute})$ pour la palette céleste, les voiles nuageux, l'adoucissement du paysage et l'indice d'observation.
- **Optimisation et assainissement du moteur physique** :
  - Élimination des fonctions orphelines et consolidation autour de la fonction unifiée `computeDustFactor`.
  - Sécurisation du calcul de l'AOD effectif avec plancher d'intégrité strict.

---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `1.1.1` (Code `13`).
- **Synchronisation dynamique intégrale** : Alignement strict dans `app.json`, `package.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé à 0 erreur.
- **Audit Astrophysique & Canonique** : 24 tests unitaires scientifiques validés avec succès (24/24 PASS).
- **Distribution** : Prise en charge native d'Obtainium et des Releases GitHub.

---

### 📦 Informations sur l'exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.1.1` (Code `13`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% Autonome, sans publicité, sans traçage |
