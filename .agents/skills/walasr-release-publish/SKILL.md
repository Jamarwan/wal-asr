---
name: walasr-release-publish
description: >-
  Automatise et régit le cycle complet de versioning, génération des notes de version (Release Notes),
  compilation/validation, commit Git conventionnel, création de tag annoté et publication (push --tags)
  pour l'application Wal-Asr, avec règle stricte d'exclusion des travaux de recherche/études internes.
---

# Wal-Asr Release & Publish · Protocole Officiel de Déploiement

Ce skill formalise et automatise l'ensemble de la chaîne de versioning, de qualification, de documentation publique, de taggage et de publication de **Wal-Asr (العَصْر)** vers GitHub, déclenchant le workflow CI/CD GitHub Actions pour Obtainium et les utilisateurs finaux.

---

## 🎯 Quand utiliser ce skill

- L'utilisateur demande de publier une nouvelle version, préparer une release, taguer ou commiter/pusher la version.
- Incrément de version applicative (`versionName`, `versionCode`).
- Rédaction et validation des Release Notes officielles (`release-notes/RELEASE_NOTES_vX.Y.Z.md`).
- Validation d'intégrité avant publication (TypeScript, assets, diff git).
- Création de tag Git annoté (`vX.Y.Z`) et synchronisation sur `origin main --tags`.

---

## 🔒 RÈGLE INVIOLABLE : Confidentialité & Portée des Release Notes

> [!CAUTION]
> **EXCLUSION STRICTE DES ÉTUDES ET R&D INTERNES DANS LES RELEASE NOTES PUBLIQUES**
>
> 1. **Aucune mention** des études scientifiques exploratoires internes, benchmarks confidentiels, analyses comparatives d'angles, ou scripts de génération de rapports Word/DOCX (`scripts/etude/`, etc.) ne doit figurer dans les notes de version publiques ni dans les messages de commit de release.
> 2. Les Release Notes s'adressent **exclusivement aux fidèles et utilisateurs finaux** de l'application, ainsi qu'aux mainteneurs de distribution (GitHub Releases, Obtainium, F-Droid).
> 3. Elles doivent valoriser :
>    - Les nouvelles fonctionnalités utilisateur et perfectionnements visuels (Lottie, typographie, contrastes, widgets).
>    - Les gains de précision astronomique perceptibles (altitude avec réfraction, Ta'āmud, azimuts).
>    - L'accessibilité, les corrections d'ergonomie et le support multilingue (Français, Anglais, Arabe).
>    - La stabilité, les performances et les caractéristiques techniques du binaire (`walasr.apk`).

---

## 📋 Checklist des 4 Fichiers de Versioning

Lors d'un saut de version, **les 4 fichiers suivants doivent être impérativement et simultanément alignés** :

| # | Fichier | Propriété à incrémenter | Exemple (pour v1.0.6, Code 7) |
| :-: | :--- | :--- | :--- |
| **1** | `android/app/build.gradle` | `versionCode`<br>`versionName` | `versionCode 7`<br>`versionName "1.0.6"` |
| **2** | `package.json` | `"version"` | `"version": "1.0.6"` |
| **3** | `app.json` | `expo.version`<br>`expo.android.versionCode` | `"version": "1.0.6"`<br>`"versionCode": 7` |
| **4** | `src/components/SettingsModal.tsx` | Fallback version UI | `'v1.0.6'` |

---

## 📝 Structure Standardisée de `release-notes/RELEASE_NOTES_vX.Y.Z.md`

Chaque release doit s'accompagner d'un fichier de notes de version dans le dossier `release-notes/` nommé `release-notes/RELEASE_NOTES_v<version>.md` suivant cette structure canonique :

```markdown
# 🌟 Wal-Asr vX.Y.Z · [Titre Évocateur de la Release]

[Phrase de synthèse élégante décrivant la proposition de valeur de cette version].

---

### ☀️ Télémétrie Céleste & Expérience Visuelle
- [Description des améliorations graphiques, animations Lottie, filtres de couleur en mémoire, etc.]

### 🕌 Calculs Astronomiques & Orientation Sacrée
- [Précisions géodésiques WGS84, coordonnées Kaaba, réfraction Kasten-Young, etc.]

### 🎨 Thèmes, Ergonomie & Multilingue
- [Harmonisation des contrastes, typographie Hafs / Outfit, traductions FR/EN/AR].

---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `X.Y.Z` (Code `N`).
- **Synchronisation dynamique intégrale** : Alignement dans `app.json`, `package.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé à 0 erreur.
- **Distribution** : Prise en charge native d'Obtainium et des Releases GitHub.

---

### 📦 Informations sur l'exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `X.Y.Z` (Code `N`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% Autonome, sans publicité, sans traçage |
```

---

## ⚙️ Protocole d'Exécution Étape par Étape

### Étape 1 : Contrôles d'Intégrité Pré-Release (Pre-Flight)

1. **Vérification TypeScript** :
   ```powershell
   npx tsc --noEmit
   ```
   Doit renvoyer `0` erreur.

2. **Synchronisation des Icônes et Assets (si modifiés)** :
   ```powershell
   node .agents/skills/generate-app-icons/scripts/generate-icons.mjs --all
   ```

3. **Vérification du statut Git** :
   ```powershell
   git status
   ```
   S'assurer qu'aucun fichier temporaire de test ou script d'étude n'est accidentellement tracké.

---

### Étape 2 : Staging Sélectif

Ne stager que les fichiers applicatifs, les composants modifiés, les assets et la note de version :

```powershell
git add android/app/build.gradle app.json package.json src/components/SettingsModal.tsx
git add src/ release-notes/RELEASE_NOTES_vX.Y.Z.md
# Ajouter les skills ou scripts publics modifiés si applicable
git add .agents/skills/
```

> [!WARNING]
> Ne jamais faire un `git add .` aveugle si des fichiers d'expérimentation ou des exports bureautiques volumineux non ignorés sont présents dans le répertoire.

---

### Étape 3 : Commit Conventionnel de Release

Le message de commit doit respecter la nomenclature conventionnelle :

```powershell
git commit -m "chore(release): preparation de la release vX.Y.Z (code N) et note de version"
```

---

### Étape 4 : Création du Tag Git Annoté

Le tag doit toujours être annoté (`-a`) et préfixé par la lettre `v` :

```powershell
git tag -a vX.Y.Z -m "vX.Y.Z"
```

*Exemple pour v1.0.6 :*
```powershell
git tag -a v1.0.6 -m "v1.0.6"
```

---

### Étape 5 : Push vers GitHub & Déclenchement du CI/CD

Pousser simultanément la branche `main` et les tags associés :

```powershell
git push origin main --tags
```

Ou utiliser le script utilitaire dédié :
```powershell
powershell -ExecutionPolicy Bypass -File scripts/publish-release.ps1 -Tag vX.Y.Z
```

Ce push déclenche automatiquement le workflow GitHub Actions (`.github/workflows/build-release.yml`) qui :
1. Compile l'APK release optimisé avec ProGuard/R8.
2. Signe le package et génère le hachage SHA256.
3. Publie la release officielle sur GitHub avec `walasr.apk` attaché.
4. Distribue la mise à jour aux utilisateurs via Obtainium.

---

## 🔍 Validation Post-Publication

1. Vérifier le pipeline GitHub Actions : `https://github.com/Jamarwan/wal-asr/actions`
2. Vérifier la page des Releases : `https://github.com/Jamarwan/wal-asr/releases/tag/vX.Y.Z`
3. Vérifier que la note de version publiée est claire, complète et exempte de tout terme confidentiel de recherche.
