/**
 * Profil de prière automatique selon le lieu (méthode de calcul, madhhab, règle de haute latitude).
 * Fichier TypeScript pur (sans React Native) : partagé avec le site web via scripts/sync.mjs.
 */

export type CalculationMethodKey =
  | 'MuslimWorldLeague'
  | 'UmmAlQura'
  | 'Egyptian'
  | 'NorthAmerica'
  | 'Dubai'
  | 'Qatar'
  | 'Kuwait'
  | 'Singapore'
  | 'MoonsightingCommittee'
  | 'Turkey'
  | 'Tehran'
  | 'Jafari'
  | 'GulfRegion'
  | 'UOIF'
  | 'Russia'
  | 'JAKIM'
  | 'Tunisia'
  | 'Algeria'
  | 'KEMENAG'
  | 'Morocco'
  | 'Lisbon'
  | 'Jordan';

export type MadhabKey = 'shafi' | 'hanafi';

export type HighLatitudeRuleKey =
  | 'middleofthenight'
  | 'seventhofthenight'
  | 'twilightangle';

export interface AutomatedPrayerProfile {
  method: CalculationMethodKey;
  madhab: MadhabKey;
  highLatitudeRule: HighLatitudeRuleKey;
  regionNameFr: string;
  regionNameAr: string;
  regionNameEn: string;
  reasonFr: string;
  reasonAr: string;
  reasonEn: string;
}

/**
 * Détermine et configure automatiquement la convention de prière optimale
 * (Méthode de calcul, Madhab, Règle de haute latitude) selon la position géographique.
 */
export function getAutomatedPrayerProfile(
  country?: string,
  countryCode?: string,
  latitude?: number,
  longitude?: number
): AutomatedPrayerProfile {
  const c = (country || '').toLowerCase();
  const code = (countryCode || '').toUpperCase();
  const lat = latitude ?? 0;

  // 1. Règle des hautes latitudes automatique (latitude >= 48°N ou <= -48°S)
  const isHighLat = Math.abs(lat) >= 48.0;
  const highLatRule: HighLatitudeRuleKey = isHighLat ? 'seventhofthenight' : 'middleofthenight';

  // 2. Arabie Saoudite, Yémen, Oman, Bahreïn -> Oumm al-Qura & Standard
  if (
    code === 'SA' || code === 'YE' || code === 'OM' || code === 'BH' ||
    c.includes('saoudite') || c.includes('saudi') || c.includes('yémen') || c.includes('yemen') || c.includes('oman')
  ) {
    return {
      method: 'UmmAlQura',
      madhab: 'shafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'Péninsule Arabique & Arabie Saoudite',
      regionNameAr: 'المملكة العربية السعودية والخليج',
      regionNameEn: 'Saudi Arabia & Arabian Peninsula',
      reasonFr: "Méthode officielle d'Oumm al-Qura (La Mecque / KACST) · Madhab Standard (1x)",
      reasonAr: 'تقويم أم القرى الرسمي (مكة المكرمة) · المذهب المعتمد (١x)',
      reasonEn: 'Official Umm al-Qura method (Makkah / KACST) · Standard Madhab (1x)',
    };
  }

  // 3. Émirats Arabes Unis -> Dubaï
  if (code === 'AE' || c.includes('émirats') || c.includes('emirates') || c.includes('dubai') || c.includes('dubaï')) {
    return {
      method: 'Dubai',
      madhab: 'shafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'Émirats Arabes Unis',
      regionNameAr: 'الإمارات العربية المتحدة',
      regionNameEn: 'United Arab Emirates',
      reasonFr: 'Affaires Islamiques de Dubaï (Fajr 18.2°, Icha 18.2°)',
      reasonAr: 'دائرة الشؤون الإسلامية بدبي (الفجر ١٨.٢°، العشاء ١٨.٢°)',
      reasonEn: 'Dubai Islamic Affairs standard (Fajr 18.2°, Isha 18.2°)',
    };
  }

  // 4. Qatar
  if (code === 'QA' || c.includes('qatar')) {
    return {
      method: 'Qatar',
      madhab: 'shafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'État du Qatar',
      regionNameAr: 'دولة قطر',
      regionNameEn: 'State of Qatar',
      reasonFr: 'Ministère des Awqaf du Qatar (Icha 90 min)',
      reasonAr: 'تقويم وزارة الأوقاف بقطر',
      reasonEn: 'Ministry of Awqaf Qatar standard',
    };
  }

  // 5. Koweït
  if (code === 'KW' || c.includes('kuwait') || c.includes('koweït')) {
    return {
      method: 'Kuwait',
      madhab: 'shafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'État du Koweït',
      regionNameAr: 'دولة الكويت',
      regionNameEn: 'State of Kuwait',
      reasonFr: 'Ministère des Awqaf du Koweït (Fajr 18°, Icha 17.5°)',
      reasonAr: 'تقويم وزارة الأوقاف بالكويت',
      reasonEn: 'Kuwait Ministry of Awqaf standard',
    };
  }

  // 6. Turquie, Azerbaïdjan, Balkans, Asie Centrale -> Diyanet & Madhab Hanafite
  if (
    code === 'TR' || code === 'AZ' || code === 'UZ' || code === 'KZ' || code === 'TM' || code === 'KG' ||
    code === 'BA' || code === 'AL' || code === 'XK' ||
    c.includes('turquie') || c.includes('turkey') || c.includes('azerbaïdjan') || c.includes('bosnie')
  ) {
    return {
      method: 'Turkey',
      madhab: 'hanafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'Turquie & Régions Hanafites',
      regionNameAr: 'تركيا ومناطق المذهب الحنفي',
      regionNameEn: 'Turkey & Hanafi regions',
      reasonFr: 'Diyanet İşleri Başkanlığı · Madhab Hanafite (Ombre = 2x)',
      reasonAr: 'رئاسة الشؤون الدينية التركية (ديانت) · مذهب حنفي (٢x)',
      reasonEn: 'Presidency of Religious Affairs (Diyanet) · Hanafi Madhab',
    };
  }

  // 7. Asie du Sud (Pakistan, Inde, Bangladesh, Afghanistan) -> MWL & Madhab Hanafite
  if (
    code === 'PK' || code === 'IN' || code === 'BD' || code === 'AF' ||
    c.includes('pakistan') || c.includes('inde') || c.includes('india') || c.includes('bangladesh')
  ) {
    return {
      method: 'MuslimWorldLeague',
      madhab: 'hanafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'Asie du Sud',
      regionNameAr: 'جنوب آسيا',
      regionNameEn: 'South Asia',
      reasonFr: 'Convention MWL 18°/17° · Madhab Hanafite prédominant (Ombre = 2x)',
      reasonAr: 'معيار ١٨° / ١٧° · المذهب الحنفي (ظل ٢x)',
      reasonEn: 'MWL standard · Hanafi Madhab (Shadow = 2x)',
    };
  }

  // 8. Égypte, Soudan, Libye, Tunisie, Algérie, Maroc, Mauritanie -> Autorité Égyptienne & Madhab Standard
  if (
    code === 'EG' || code === 'MA' || code === 'DZ' || code === 'TN' || code === 'LY' || code === 'SD' ||
    code === 'MR' || code === 'TD' || code === 'NE' ||
    c.includes('égypte') || c.includes('egypt') || c.includes('maroc') || c.includes('morocco') ||
    c.includes('algérie') || c.includes('algeria') || c.includes('tunisie') || c.includes('tunisia') ||
    c.includes('libye') || c.includes('libya') || c.includes('soudan') || c.includes('sudan') ||
    c.includes('mauritanie') || c.includes('tchad') || c.includes('niger')
  ) {
    return {
      method: 'Egyptian',
      madhab: 'shafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'Égypte, Maghreb & Sahel',
      regionNameAr: 'مصر والمغرب العربي وبلاد الساحل',
      regionNameEn: 'Egypt, Maghreb & North Africa',
      reasonFr: 'Autorité Générale Égyptienne (Fajr 19.5°, Icha 17.5°) · Madhab Standard (Malikite)',
      reasonAr: 'الهيئة المصرية العامة للمساحة (الفجر ١٩.٥°، العشاء ١٧.٥°) · مذهب مالكي',
      reasonEn: 'Egyptian General Authority (Fajr 19.5°, Isha 17.5°) · Standard Madhab',
    };
  }

  // 9. Amérique du Nord (USA, Canada) -> ISNA
  if (
    code === 'US' || code === 'CA' ||
    c.includes('états-unis') || c.includes('united states') || c.includes('canada')
  ) {
    return {
      method: 'NorthAmerica',
      madhab: 'shafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'Amérique du Nord (USA & Canada)',
      regionNameAr: 'أمريكا الشمالية (ISNA)',
      regionNameEn: 'North America (ISNA)',
      reasonFr: 'ISNA (Fajr 15°, Icha 15°) · Madhab Standard',
      reasonAr: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA : ١٥° / ١٥°)',
      reasonEn: 'Islamic Society of North America (15°/15°) · Standard Madhab',
    };
  }

  // 10. Singapour, Malaisie, Indonésie -> MUIS
  if (
    code === 'SG' || code === 'MY' || code === 'ID' || code === 'BN' ||
    c.includes('singapour') || c.includes('singapore') || c.includes('malaisie') || c.includes('indonésie')
  ) {
    return {
      method: 'Singapore',
      madhab: 'shafi',
      highLatitudeRule: highLatRule,
      regionNameFr: 'Asie du Sud-Est (Singapour, Malaisie, Indonésie)',
      regionNameAr: 'جنوب شرق آسيا (MUIS)',
      regionNameEn: 'Southeast Asia (MUIS)',
      reasonFr: 'MUIS Singapour (Fajr 20°, Icha 18°) · Madhab Chaféite',
      reasonAr: 'المجلس الإسلامي لسنغافورة (MUIS) · مذهب شافعي',
      reasonEn: 'MUIS Singapore standard (Fajr 20°, Isha 18°) · Shafi\'i Madhab',
    };
  }

  // 11. France, Sénégal, Guinée, Mali, Côte d'Ivoire, Europe & Reste du monde -> MWL
  return {
    method: 'MuslimWorldLeague',
    madhab: 'shafi',
    highLatitudeRule: highLatRule,
    regionNameFr: "France, Afrique de l'Ouest & Europe",
    regionNameAr: 'رابطة العالم الإسلامي (أوروبا وغرب إفريقيا)',
    regionNameEn: 'Muslim World League (Europe & West Africa)',
    reasonFr: 'Ligue Islamique Mondiale (MWL : Fajr 18°, Icha 17°) · Madhab Standard (Malikite / Chafi\'i)',
    reasonAr: 'رابطة العالم الإسلامي (الفجر ١٨°، العشاء ١٧°) · مذهب مالكي / شافعي',
    reasonEn: 'Muslim World League standard (Fajr 18°, Isha 17°) · Standard Madhab',
  };
}
