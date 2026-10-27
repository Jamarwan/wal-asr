---
name: walasr-astronomy-audit
description: >-
  Audit exhaustif, diagnostic astrophysique et validation scientifique de tous les calculs
  astronomiques, physiques, géodésiques et liturgiques de Wal-Asr (Adhan, Bennett 1982,
  Kasten-Young 1989, Qibla WGS84, Koschmieder, Odeh & Yallop, Oumm al-Qura KACST, Ta'amud ash-Shams,
  marées gravitationnelles, résolution polaire AqrabBalad). Génère automatiquement les rapports officiels.
---

# Wal-Asr Astronomy Audit · Guide Opérationnel & Banc d'Épreuve Astrophysique

Ce skill régit **l'audit complet**, la **validation numérique**, le **contrôle de conformité canonique** et la **génération automatique du rapport d'audit** pour l'ensemble des modules célestes et physiques de **Wal-Asr (العَصْر)**.

---

## 🚀 Commandes d'Exécution Rapide

### 1. Audit Astrophysique Dédié (24 Bancs d'Épreuve)
Exécute le banc d'épreuve complet (mécanique céleste, optique atmosphérique, Hilal, Ta'amud, Qibla, marées) :

```bash
# Exécution directe en console
npx tsx --tsconfig scripts/audit/tsconfig.json .agents/skills/walasr-astronomy-audit/scripts/run-astronomy-audit.ts

# Génération automatique du rapport Markdown dans reports/astronomical_audit_report.md
npx tsx --tsconfig scripts/audit/tsconfig.json .agents/skills/walasr-astronomy-audit/scripts/run-astronomy-audit.ts --report

# Export JSON structuré
npx tsx --tsconfig scripts/audit/tsconfig.json .agents/skills/walasr-astronomy-audit/scripts/run-astronomy-audit.ts --json
```

### 2. Audit Global du Projet (30 Contrôles d'Intégration)
Exécute la suite complète vérifiant la cohérence calculs ⇄ notifications ⇄ natif ⇄ configuration :

```bash
npx tsx --tsconfig scripts/audit/tsconfig.json scripts/audit/audit.ts --no-sources
```

---

## 🏛️ Règle Canonique Inviolable : Statut du Chourouq

> [!IMPORTANT]
> **5 Prières Obligatoires Strictes** : En jurisprudence islamique (*Fiqh*), les prières obligatoires sont **exclusivement au nombre de 5** :
> 1. **Fajr** (Aube véritable)
> 2. **Dhuhr** / Joumou'a le vendredi (Midi solaire après zawal)
> 3. **Asr** (Après-midi selon Shafi'i ou Hanafi)
> 4. **Maghrib** (Coucher du soleil)
> 5. **Isha** (Disparition de la lueur crépusculaire)
>
> Le **Chourouq** (Lever du soleil) est un **repère astronomique canonique** signalant la fin du temps légal de Fajr et le début du temps d'interdiction de prière (*waqt al-nahy*).
> Il ne constitue **en aucun cas une prière**. Les modules UI, widgets et notifications doivent impérativement respecter cette distinction (filtrage de `isObligatory`, suppression des mentions incorrectes de "prière de Chourouq").

---

## 🧭 Source Unique de Vérité : Coordonnées de la Kaaba (WGS84)

Toutes les coordonnées de la Sainte Kaaba sont centralisées avec une précision millimétrique dans [`src/lib/compass/qiblaMath.ts`](file:///c:/Users/AI_SSE/wal-asr/src/lib/compass/qiblaMath.ts) :

```typescript
export const KAABA_LAT = 21.4225241;        // 21° 25' 21.09" N
export const KAABA_LNG = 39.8261818;        // 39° 49' 34.25" E
export const KAABA_LON = KAABA_LNG;         // Alias rétro-compatible
export const KAABA_ELEVATION = 277;          // Mètres (cour du Masjid al-Haram)

export const KAABA_COORDINATES = {
  latitude: KAABA_LAT,
  longitude: KAABA_LNG,
  elevation: KAABA_ELEVATION,
} as const;
```

**Règle d'or** : Aucun fichier du projet ne doit redéfinir `21.4225` ou `39.8262` en dur. Tous les modules ([`Qibla.ts`](file:///c:/Users/AI_SSE/wal-asr/src/lib/adhan/Qibla.ts), [`hijriUmmAlQura.ts`](file:///c:/Users/AI_SSE/wal-asr/src/lib/hijriUmmAlQura.ts), [`taamudService.ts`](file:///c:/Users/AI_SSE/wal-asr/src/lib/taamudService.ts), [`KaabaObservatoryCard.tsx`](file:///c:/Users/AI_SSE/wal-asr/src/components/KaabaObservatoryCard.tsx), [`settingsService.ts`](file:///c:/Users/AI_SSE/wal-asr/src/lib/settingsService.ts)) doivent importer `KAABA_LAT`, `KAABA_LNG` ou `KAABA_COORDINATES`.

---

## 🔬 Les 7 Domaines Couverts par l'Audit

### 1. Horaires de Prière & Trigonométrie Solaire (`src/lib/adhan/` & `prayerService.ts`)
- **Hauteur géométrique au lever (Chourouq) et coucher (Maghrib)** : Dépression géométrique cible de $-50'$ ($-0.8333^\circ$) tenant compte de $34'$ de réfraction moyenne et $16'$ de demi-diamètre solaire. Tolérance : $\le 0.35^\circ$ ($\approx 1\text{ minute}$).
- **Midi Solaire (*Zawal*) et Dhuhr** : Vérifié par franchissement méridien vrai via `Astronomy.SearchHourAngle` avec marge de sécurité conventionnelle $+1\text{ min}$. Tolérance : $\le 1.5\text{ min}$.
- **Asr Shafi'i vs Hanafi** : Shafi'i ($1\times$ longueur d'ombre) strictement antérieur à Hanafi ($2\times$ longueur d'ombre).
- **Cercle Polaire & Nuit Polaire** : Résolution par `PolarCircleResolution.AqrabBalad` (localité la plus proche à $48.5^\circ\text{ N}$) et `SeventhOfTheNight` pour éliminer tout `NaN` à Tromsø ou Reykjavik.
- **Nuit Canonique** : Milieu de la nuit (*Nisf al-Layl*) et Dernier tiers (*Tahajjud*) ordonnés chronologiquement.

### 2. Physique Atmosphérique & Modélisation Optique (`src/lib/astronomyPhysics.ts`)
- **Réfraction de Bennett (1982)** :
  $$R(h) = \cot\left(h + \frac{7.31}{h + 4.4}\right) \times \left(\frac{P}{1010}\right) \times \left(\frac{283}{273 + T}\right)$$
  - $R(90^\circ) = 0.00'$ (zénith).
  - $R(0^\circ) \approx 34.0'$ sous $1013.25\text{ hPa}, 15^\circ\text{C}$ (et $34.5'$ sous $1010\text{ hPa}, 10^\circ\text{C}$).
  - Atténuation cubique continue (`smoothstep`) entre $-1.5^\circ$ et $-3.0^\circ$ (zéro en-dessous de $-3^\circ$).
  - Invertibilité hauteur vraie $\leftrightarrow$ apparente par point fixe avec résidu $< 0.005^\circ$.
- **Masse d'Air Optique de Kasten & Young (1989)** :
  $$X(h) = \frac{1}{\sin(h) + 0.50572 \cdot (h + 6.07995)^{-1.6364}}$$
  - Monotonie décroissante stricte de $37.9$ (horizon) à $1.000$ (zénith).
- **Extinction Spectrale & Sunset Warmth** : Facteur de rougeoiement continu entre $0$ (zénith) et $>0.5$ (horizon).
- **Visibilité Physique de Koschmieder** : $V = \frac{3.912}{\beta_{\text{ext}}}$. Décroissance continue en cas d'aérosols, de poussière saharienne ou de précipitations.
- **Déclinaison Magnétique WMM** : Modélisation géomagnétique mondiale conforme NOAA.

### 3. Géodésie & Calcul de la Qibla (`src/lib/compass/qiblaMath.ts` & `Qibla.ts`)
- **Azimut de Grand Cercle (Orthodromie)** :
  $$\theta = \operatorname{atan2}\left(\sin\Delta\lambda \cos\phi_{\text{kaaba}},\, \cos\phi \sin\phi_{\text{kaaba}} - \sin\phi \cos\phi_{\text{kaaba}} \cos\Delta\lambda\right)$$
- Écart maximal toléré avec les ellipsoïdes WGS84 certifiés : $\le 0.5^\circ$.
- Distance de Haversine calculée avec rayon terrestre moyen de $6\,371\text{ km}$.
- Résistance garantie aux singularités géométriques (Kaaba elle-même $\to 0^\circ$, antipode $\to 90^\circ$, pôle Nord $\to 140.2^\circ$).

### 4. Dynamique Lunaire & Visibilité du Croissant (`crescentVisibility.ts`, `hijriUmmAlQura.ts`)
- **Fraction Éclairée** : $k = \frac{1 - \cos\psi}{2}$ conforme à $0.5\%$ près avec les éphémérides VSOP87.
- **Orientation du Limbe (Jean Meeus, chap. 48)** : Angle parallactique $\eta$, angle du limbe $q$, angle zénithal $\chi = q - \eta$.
- **Critères de Visibilité Odeh (2004) & Yallop (1997)** : Calcul du retard (*Lag*), de l'arc de vision ($ARCV$), de l'arc de lumière ($ARCL$) et de la largeur du croissant $W$.
- **Critère Officiel Oumm al-Qura (KACST)** :
  1. Conjonction géocentrique antérieure au coucher du soleil à La Mecque au 29e jour.
  2. Coucher de la lune postérieur au coucher du soleil à La Mecque.

### 5. Alignement Solaire de la Kaaba — Ta'amud ash-Shams (`src/lib/taamudService.ts`)
- Culmination solaire au zénith de la Kaaba les 27/28 mai et 15/16 juillet ($h \ge 89.9^\circ$).
- Concordance absolue entre l'azimut du soleil et le gisement de la Qibla pour tout observateur voyant le soleil à cet instant (écart $\le 0.2^\circ$).

### 6. Marées Gravitationnelles (`src/lib/tidesService.ts`)
- Indice astronomique relatif des marées (échelle interne 20–120; ne remplace pas un coefficient portuaire SHOM).
- Syzygie (Nouvelle / Pleine Lune) $\to$ Vives-eaux (coeff $\ge 75$).
- Quadrature (Premier / Dernier Quartier) $\to$ Mortes-eaux (coeff $\le 65$).

### 7. Bannière Céleste & Astres du Ciel (`skyBodies.ts`, `celestialService.ts`)
- Trajectoires paraboliques vectorielles projetées dans le repère SVG $1470 \times 500$.
- Catalogue stéréographique de 8 planètes et 17 étoiles navigables (Falak 360°).
