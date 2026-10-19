# 🌟 Wal-Asr v1.0.9 · Harmonie de l'Horizon & Précision Céleste

Mise à jour dédiée à la cohérence géométrique et visuelle des trajectoires célestes sur l'horizon, au maintien naturel du disque lunaire au coucher, et au perfectionnement de la superposition et de l'anti-collision sur la carte du ciel.

---

### 🌅 Bannière Céleste & Ancrage à l'Horizon
- **Ancrage Rigoureux des Arcs Diurnes** : Résolution mathématique continue avec calcul d'intersection exacte à l'altitude $0^\circ$. La trajectoire en pointillés de la Lune et du Soleil vient désormais se poser avec une précision absolue sur la ligne d'horizon physique ($Y = 375\text{ px}$) au lever comme au coucher, éliminant tout arrêt prématuré en plein ciel.
- **Altitude Apparente et Coucher Lunaire** : Ajustement de la courbe de projection altimétrique près de l'horizon, garantissant que le disque lunaire demeure élégamment visible au-dessus du plan d'eau aux altitudes positives ($+01^\circ 22'$) avant son immersion progressive au coucher astronomique.
- **Pureté Visuelle de la Lune** : Préservation intégrale de la transparence de la partie non éclairée (aucun masque ni liseré parasite), laissant transparaître le ciel authentique avec son terminateur canonique net.

### 🌌 Carte Céleste 2D Méridienne
- **Priorité d'Affichage Céleste** : La Lune, astre le plus proche de la Terre, est désormais garantie au premier plan par rapport aux planètes et corps lointains du système solaire.
- **Anti-Collision Intelligente des Conjonctions** : En cas de conjonction étroite (notamment avec Pluton), les libellés planétaires se décalent latéralement (à gauche ou à droite) et le nom de la Lune reste parfaitement ancré au-dessus de son disque, évitant tout chevauchement textuel sur sa surface ou sous la ligne d'horizon.

---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `1.0.9` (Code `10`).
- **Synchronisation dynamique intégrale** : Alignement strict dans `app.json`, `package.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé à 0 erreur.
- **Distribution** : Prise en charge native d'Obtainium et des Releases GitHub avec compilation CI/CD automatique.

---

### 📦 Informations sur l'exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.9` (Code `10`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% Autonome, sans publicité, sans traçage |
