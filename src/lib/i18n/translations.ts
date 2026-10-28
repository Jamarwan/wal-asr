export type SupportedLanguage = 'fr' | 'en' | 'ar';

export interface TranslationStrings {
  languageName: string;
  isRTL: boolean;

  // Onboarding
  salam: string;
  salamTranslation: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  surahAsrBadge: string;
  surahAsrArabic: string;
  surahAsrTranslation: string;
  surahAsrReflection: string;
  featureOfflineTitle: string;
  featureOfflineDesc: string;
  featurePrivacyTitle: string;
  featurePrivacyDesc: string;
  continue: string;
  back: string;
  skip: string;
  stepLocationTitle: string;
  stepLocationDesc: string;
  whereAreYouTitle: string;
  whereAreYouDesc: string;
  manualLocationTitle: string;
  manualLocationDesc: string;
  searchCityLabel: string;
  searchCityPlaceholder: string;
  searchCityCaption: string;
  decimalCoordsLabel: string;
  latitudePlaceholder: string;
  longitudePlaceholder: string;
  coordErrorLat: string;
  coordErrorLng: string;
  selectedLocationLabel: string;
  noResultsFound: string;
  useGpsBtn: string;
  detectingGps: string;
  gpsDetected: string;
  orChooseCity: string;
  stepMethodTitle: string;
  stepMethodDesc: string;
  stepJurisprudenceTitle: string;
  stepJurisprudenceDesc: string;
  madhabTitle: string;
  madhabSectionSub: string;
  madhabStandard: string;
  madhabStandardDesc: string;
  madhabHanafi: string;
  madhabHanafiDesc: string;
  autoMethodRecommendedPrefix: string;
  customMethodToggleExpand: string;
  customMethodToggleCollapse: string;
  prayerFajr: string;
  prayerSunrise: string;
  prayerDhuhr: string;
  prayerAsr: string;
  prayerMaghrib: string;
  prayerIsha: string;
  notifPromptTitle: string;
  notifPromptDesc: string;
  notifYesBtn: string;
  notifNotNowBtn: string;
  notifGrantedNote: string;
  stepReadyTitle: string;
  stepReadyDesc: string;
  startBtn: string;

  // Step 5 – Adhan Voice & Alerts
  stepAdhanTitle: string;
  stepAdhanDesc: string;
  adhanVoiceSectionTitle: string;
  adhanVoiceSectionSub: string;
  adhanMakkahTitle: string;
  adhanMakkahSub: string;
  adhanMadinahTitle: string;
  adhanMadinahSub: string;
  adhanQudsTitle: string;
  adhanQudsSub: string;
  adhanAbdulBasitTitle: string;
  adhanAbdulBasitSub: string;
  adhanBeepTitle: string;
  adhanBeepSub: string;
  preReminderSectionTitle: string;
  preReminderSectionSub: string;
  preReminderExact: string;
  preReminder5: string;
  preReminder10: string;
  preReminder15: string;
  preReminder20: string;
  statusBarSectionTitle: string;
  statusBarSectionSub: string;
  statusBarEnableTitle: string;
  statusBarEnableDesc: string;
  audioPreviewPlay: string;
  audioPreviewStop: string;

  // Step 6 – Appearance & Screen
  stepAppearanceTitle: string;
  stepAppearanceDesc: string;
  themeSectionTitle: string;
  themeSectionSub: string;
  themeAutoTitle: string;
  themeAutoDesc: string;
  themeDarkTitle: string;
  themeDarkDesc: string;
  themeLightTitle: string;
  themeLightDesc: string;
  screenSectionTitle: string;
  screenSectionSub: string;
  screenReadingTitle: string;
  screenReadingDesc: string;
  screenAlwaysTitle: string;
  screenAlwaysDesc: string;
  screenNeverTitle: string;
  screenNeverDesc: string;

  // Step 7 – Holy Quran
  stepQuranTitle: string;
  stepQuranDesc: string;
  reciterSectionTitle: string;
  reciterSectionSub: string;
  reciterMisharyName: string;
  reciterMisharySub: string;
  reciterAbdulBasitName: string;
  reciterAbdulBasitSub: string;
  reciterHusaryName: string;
  reciterHusarySub: string;
  reciterGhamdiName: string;
  reciterGhamdiSub: string;
  reciterMinshawiName: string;
  reciterMinshawiSub: string;
  reciterMuaiqlyName: string;
  reciterMuaiqlySub: string;
  translationSectionTitle: string;
  translationSectionSub: string;
  translationFrTitle: string;
  translationFrDesc: string;
  translationEnTitle: string;
  translationEnDesc: string;
  translationArTitle: string;
  translationArDesc: string;

  // Step 8 – Recap
  recapNotifLabel: string;
  recapAdhanLabel: string;
  recapStatusBarLabel: string;
  recapThemeLabel: string;
  recapScreenLabel: string;
  recapQuranLabel: string;
  recapQiblaLabel: string;
  recapQiblaValue: string;
  recapNotifEnabled: string;
  recapNotifDisabled: string;
  recapStatusBarEnabled: string;
  recapStatusBarDisabled: string;
  recapThemeAuto: string;
  recapThemeDark: string;
  recapThemeLight: string;
  recapScreenReading: string;
  recapScreenAlways: string;
  recapScreenNever: string;
  recapAdhanMakkah: string;
  recapAdhanMadinah: string;
  recapAdhanQuds: string;
  recapAdhanAbdulBasit: string;
  recapAdhanBeep: string;
  recapReminderExact: string;
  recapQuranMishary: string;
  recapQuranAbdulBasit: string;
  recapQuranHusary: string;
  recapQuranGhamdi: string;
  recapQuranMinshawi: string;
  recapQuranMuaiqly: string;
  recapTranslationAr: string;
  recapTranslationEn: string;
  recapTranslationFr: string;
  recapTodayTimes: string;

  // Tabs
  tabDashboard: string;
  tabPrayers: string;
  tabWeather: string;
  tabQibla: string;
  tabQuran: string;
  tabSun: string;
  tabMoon: string;

  // Keep Awake Settings
  keepAwakeTitle: string;
  keepAwakeDesc: string;
  keepAwakeReadingListening: string;
  keepAwakeAlways: string;
  keepAwakeNever: string;

  // Hero Card
  nextPrayerLabel: string;
  sunriseEventLabel: string;
  previousPrayerLabel: string;
  elapsedLabel: string;
  inTimePrefix: string;
  hoursShort: string;
  minutesShort: string;

  // Calendar Card
  calendarCardTitle: string;
  calendarCardSubtitle: string;
  todayLabel: string;
  solarGregorian: string;
  lunarHijri: string;
  weekSchedule: string;

  // Prayer Times List & Table
  prayerListTitle: string;
  dailyViewSub: string;
  weeklyViewSub: string;
  monthlyViewSub: string;
  annualViewSub: string;
  viewDay: string;
  viewWeek: string;
  viewMonth: string;
  viewYear: string;
  soonBadge: string;
  landscapeHint: string;
  landscapeActive: string;
  landscapeTableBtn: string;
  tableDateCol: string;
  tableHijriCol: string;

  // Weather Card
  weatherCardTitle: string;
  weatherUnavailable: string;
  weatherStale: string;
  weatherEstimated: string;
  details24h: string;
  feelsLike: string;
  humidity: string;

  // Tides Card (Marées)
  tidesTitle: string;
  highTide: string;
  lowTide: string;
  springTide: string;
  neapTide: string;
  intermediateTide: string;
  tidalCoefficient: string;
  tideRising: string;
  tideFalling: string;
  nextSpringTide: string;
  tidesHonestyNote: string;
  highTidesLabel: string;
  lowTidesLabel: string;

  // Visible Celestial Bodies Card (Astres visibles)
  visibleBodiesTitle: string;
  visibleBodiesSub: string;
  filterAll: string;
  filterPlanetsMoon: string;
  filterStars: string;
  altitudeLabel: string;
  azimuthLabel: string;
  magnitudeLabel: string;
  categoryPlanet: string;
  categoryStar: string;
  categoryMoon: string;
  categorySun: string;
  noBodiesVisible: string;
  bodyAboveHorizon: string;
  bodiesAboveHorizon: string;

  // Ephemeris Card
  ephemerisCardTitle: string;
  sunLabel: string;
  moonLabel: string;
  riseLabel: string;
  setLabel: string;
  dayLengthLabel: string;

  // Qibla Compass
  qiblaCompassTitle: string;
  fromTrueNorth: string;
  alignedMecca: string;
  turnDegree: string;
  turnRight: string;
  turnLeft: string;
  phoneHeading: string;
  kaabaDistance: string;
  hardwareAccuracy: string;
  accuracyExcellent: string;
  accuracyMedium: string;
  accuracyLow: string;
  tiltPhoneFlat: string;
  calibrateCompassMotion: string;

  // Settings
  settingsTitle: string;
  settingsSubtitle: string;
  applyAndClose: string;
  settingsTabLocation: string;
  settingsTabPrayers: string;
  settingsTabTheme: string;
  settingsTabAudio: string;
  settingsTabAbout: string;
  settingsTabQuran: string;
  settingsTabWidgets: string;

  // AlAdhan Verification
  aladhanVerificationTitle: string;
  aladhanVerificationSub: string;
  aladhanExactMatch: string;
  aladhanSlightDiff: string;
  aladhanDivergent: string;
  aladhanOffline: string;
  aladhanLocalHeader: string;
  aladhanApiHeader: string;
  aladhanDiffHeader: string;
  aladhanSyncBtn: string;
  aladhanSyncing: string;
  aladhanLastSync: string;
  aladhanMethodServer: string;
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationStrings> = {
  fr: {
    languageName: 'Français',
    isRTL: false,
    salam: 'Que la paix soit sur vous',
    salamTranslation: "Ainsi que la miséricorde d'Allah et Ses bénédictions.",
    welcomeTitle: 'Bienvenue',
    welcomeSubtitle: 'Harmonie entre mécanique céleste, prières canoniques et prévisions météo.',
    surahAsrBadge: 'Sourate Al-’Asr · Le Temps (103)',
    surahAsrArabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\nوَالْعَصْرِ ﴿١﴾ إِنَّ الْإِنْسَانَ لَفِي خُسْرٍ ﴿٢﴾ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ ﴿٣﴾',
    surahAsrTranslation: '« Par le Temps ! L’homme est certes en perdition, sauf ceux qui croient et accomplissent les bonnes œuvres, s\'enjoignent mutuellement la vérité et s\'enjoignent mutuellement l\'endurance. »',
    surahAsrReflection: 'L\'inspiration de Wal-asr : sacraliser chaque instant, veiller sur la prière et harmoniser notre vie au rythme du ciel.',
    featureOfflineTitle: '100% Hors-Ligne & Précis',
    featureOfflineDesc: "Calculs mathématiques purs sans dépendre d'un serveur tiers.",
    featurePrivacyTitle: 'Privé & Sans Publicité',
    featurePrivacyDesc: 'Aucune collecte, aucune donnée personnelle requise.',
    continue: 'Continuer',
    back: 'Retour',
    skip: 'Passer',
    stepLocationTitle: 'Votre Localisation',
    stepLocationDesc: 'Nécessaire pour calculer avec exactitude les angles du Soleil et les heures canoniques.',
    whereAreYouTitle: 'Où êtes-vous ?',
    whereAreYouDesc: 'Les heures de prière dépendent de l’endroit où vous êtes. Vos coordonnées sont chiffrées sur cet appareil et ne le quittent jamais.',
    manualLocationTitle: 'Localisation manuelle',
    manualLocationDesc: 'Recherchez et appuyez sur un résultat pour terminer – ou saisissez la latitude et la longitude ci-dessous et appuyez sur Continuer.',
    searchCityLabel: 'Rechercher une ville ou une adresse',
    searchCityPlaceholder: 'par ex. Le Caire, Londres, code postal...',
    searchCityCaption: 'Résultats d\'OpenStreetMap (Nominatim). À utiliser avec respect – pas pour le géocodage en masse.',
    decimalCoordsLabel: 'Coordonnées décimales',
    latitudePlaceholder: 'Latitude',
    longitudePlaceholder: 'Longitude',
    coordErrorLat: 'Latitude invalide (doit être comprise entre -90 et 90)',
    coordErrorLng: 'Longitude invalide (doit être comprise entre -180 et 180)',
    selectedLocationLabel: 'Position sélectionnée',
    noResultsFound: 'Aucun résultat trouvé pour cette recherche',
    useGpsBtn: 'Utiliser ma position GPS',
    detectingGps: 'Détection satellite en cours...',
    gpsDetected: 'Position satellite verrouillée',
    orChooseCity: 'Ou choisissez une ville de référence',
    stepMethodTitle: 'Convention de Calcul',
    stepMethodDesc: 'Sélectionnez la convention reconnue par les autorités religieuses de votre région.',
    stepJurisprudenceTitle: 'Jurisprudence & Calcul des Prières',
    stepJurisprudenceDesc: 'La méthode est automatiquement adaptée à votre région. Choisissez votre école pour la prière du Asr.',
    madhabTitle: 'École Juridique (Prière du Asr)',
    madhabSectionSub: "Détermine l'heure d'entrée du Asr selon la règle de l'ombre",
    madhabStandard: "Standard (Chafi'i, Maliki, Hanbali)",
    madhabStandardDesc: "Ombre égale à 1x la taille de l'objet (majorité du monde musulman).",
    madhabHanafi: 'Hanafi',
    madhabHanafiDesc: "Ombre égale à 2x la taille de l'objet (Turquie, Asie du Sud).",
    autoMethodRecommendedPrefix: 'Recommandé automatiquement',
    customMethodToggleExpand: 'Modifier pour une situation spécifique / mosquée...',
    customMethodToggleCollapse: 'Masquer les autres méthodes',
    prayerFajr: 'Fajr',
    prayerSunrise: 'Chourouq',
    prayerDhuhr: 'Dhouhr',
    prayerAsr: 'Asr',
    prayerMaghrib: 'Maghrib',
    prayerIsha: 'Icha',
    notifPromptTitle: 'Vous notifier aux heures de prière ?',
    notifPromptDesc: "Soyez averti à l'entrée de chaque prière par l'Adhan ou un rappel sonore discret.",
    notifYesBtn: 'Oui, notifiez-moi',
    notifNotNowBtn: 'Pas maintenant',
    notifGrantedNote: '✓ Notifications autorisées',
    stepReadyTitle: 'Tout est configuré',
    stepReadyDesc: "Vos heures de prière, la boussole de la Qibla et les éphémérides célestes sont prêtes à l'emploi.",
    startBtn: "Entrer dans l'application",

    // Step 4 – Adhan & Notifications
    stepAdhanTitle: "Adhan & Notifications",
    stepAdhanDesc: "Configuration par défaut, modifiable à tout moment dans les Paramètres.",
    adhanVoiceSectionTitle: "Voix de l'appel à la prière",
    adhanVoiceSectionSub: "Sélectionnez la mélodie de l'Adhan diffusée à l'heure de la prière",
    adhanMakkahTitle: 'La Mecque (Al-Masjid Al-Haram)',
    adhanMakkahSub: 'Voix majestueuse du Muadhin de La Mecque',
    adhanMadinahTitle: 'Médine (Masjid An-Nabawi)',
    adhanMadinahSub: "Douceur et sérénité de Médine l'Illuminée",
    adhanQudsTitle: 'Al-Quds (Mosquée Al-Aqsa)',
    adhanQudsSub: 'Tonalité traditionnelle palestinienne',
    adhanAbdulBasitTitle: 'Égypte (Cheikh Abdul Basit)',
    adhanAbdulBasitSub: "Makam traditionnel d'Égypte réputé",
    adhanBeepTitle: 'Sonnerie du téléphone (par défaut)',
    adhanBeepSub: 'Notification système standard de votre appareil',
    preReminderSectionTitle: 'Rappel avant la prière',
    preReminderSectionSub: 'Alerte anticipée pour préparer vos ablutions et rejoindre la mosquée',
    preReminderExact: '0 min',
    preReminder5: '5 min',
    preReminder10: '10 min',
    preReminder15: '15 min',
    preReminder20: '20 min',
    statusBarSectionTitle: "Barre d'état & Écran de verrouillage",
    statusBarSectionSub: 'Gardez la prochaine prière et le compte à rebours visibles en permanence',
    statusBarEnableTitle: 'Affichage permanent en direct (Recommandé)',
    statusBarEnableDesc: 'Affiche la prochaine prière et son décompte dynamique en temps réel',
    audioPreviewPlay: 'Écouter',
    audioPreviewStop: 'Stop',

    // Step 6 – Appearance & Screen
    stepAppearanceTitle: 'Apparence & Veille',
    stepAppearanceDesc: "Personnalisez le thème visuel et le comportement de l'écran pendant la lecture et l'écoute.",
    themeSectionTitle: 'Apparence & Thème Visuel',
    themeSectionSub: "Sélectionnez le style d'affichage de l'application",
    themeAutoTitle: 'Automatique (Système)',
    themeAutoDesc: "S'adapte au mode sombre/clair de votre téléphone",
    themeDarkTitle: 'Mode Sombre (Recommandé)',
    themeDarkDesc: 'Émeraude profond reposant pour les yeux et économe',
    themeLightTitle: 'Mode Clair',
    themeLightDesc: 'Affichage lumineux et contrasté',
    screenSectionTitle: "Maintien de l'écran allumé",
    screenSectionSub: "Empêche l'extinction de l'écran pendant vos sessions",
    screenReadingTitle: 'Pendant lecture et audio (Recommandé)',
    screenReadingDesc: "L'écran reste allumé uniquement lors de la lecture du Coran",
    screenAlwaysTitle: "Toujours (quand l'app est ouverte)",
    screenAlwaysDesc: "Garde l'écran actif sur tous les onglets",
    screenNeverTitle: 'Normal (délai standard)',
    screenNeverDesc: "L'écran s'éteint selon le réglage habituel d'Android",

    // Step 7 – Holy Quran
    stepQuranTitle: 'Saint Coran & Récitation',
    stepQuranDesc: "Choisissez votre récitateur de référence et la langue d'affichage de la traduction des versets.",
    reciterSectionTitle: 'Récitateur favori',
    reciterSectionSub: "Voix officielle pour l'écoute des sourates et versets",
    reciterMisharyName: 'Mishary Rashid Alafasy',
    reciterMisharySub: 'Mélodieuse, claire et très expressive (Recommandé)',
    reciterAbdulBasitName: 'Abdul Basit Abdus Samad',
    reciterAbdulBasitSub: 'Murattal légendaire égyptien',
    reciterHusaryName: 'Mahmoud Khalil Al-Husary',
    reciterHusarySub: 'Tajweed de référence mondiale',
    reciterGhamdiName: 'Saad Al-Ghamdi',
    reciterGhamdiSub: 'Récitation fluide et apaisante',
    reciterMinshawiName: 'Mohamed Siddiq El-Minshawi',
    reciterMinshawiSub: 'Élévation spirituelle et recueillement profond',
    reciterMuaiqlyName: 'Maher Al-Muaiqly',
    reciterMuaiqlySub: 'Imam de la Grande Mosquée de La Mecque',
    translationSectionTitle: 'Affichage de la traduction',
    translationSectionSub: 'Personnalisez la lecture des versets selon votre langue',
    translationFrTitle: 'Français & Arabe',
    translationFrDesc: 'Traduction française intégrale sous chaque verset (Hamidullah)',
    translationEnTitle: 'Anglais & Arabe',
    translationEnDesc: 'Traduction anglaise de référence (Saheeh International)',
    translationArTitle: 'Arabe seul (Mushaf pur)',
    translationArDesc: 'Affichage exclusif des versets en calligraphie Uthmani',

    // Step 8 – Recap
    recapNotifLabel: 'Notifications',
    recapAdhanLabel: 'Adhan & Rappel',
    recapStatusBarLabel: "Barre d'état",
    recapThemeLabel: 'Thème',
    recapScreenLabel: "Maintien de l'écran",
    recapQuranLabel: 'Saint Coran',
    recapQiblaLabel: 'Boussole Qibla',
    recapQiblaValue: 'Capteurs GNSS & WGS84 3D',
    recapNotifEnabled: 'Activées (Adhan & Rappels)',
    recapNotifDisabled: 'Désactivées',
    recapStatusBarEnabled: 'Activée (En continu)',
    recapStatusBarDisabled: 'Désactivée',
    recapThemeAuto: 'Automatique (Système)',
    recapThemeDark: 'Mode Sombre',
    recapThemeLight: 'Mode Clair',
    recapScreenReading: 'Pendant lecture & écoute',
    recapScreenAlways: 'Toujours',
    recapScreenNever: 'Délai standard',
    recapAdhanMakkah: 'La Mecque',
    recapAdhanMadinah: 'Médine',
    recapAdhanQuds: 'Al-Quds',
    recapAdhanAbdulBasit: 'Abdul Basit',
    recapAdhanBeep: 'Sonnerie téléphone',
    recapReminderExact: "À l'heure",
    recapQuranMishary: 'Mishary Alafasy',
    recapQuranAbdulBasit: 'Abdul Basit',
    recapQuranHusary: 'Al-Husary',
    recapQuranGhamdi: 'Saad Al-Ghamdi',
    recapQuranMinshawi: 'El-Minshawi',
    recapQuranMuaiqly: 'Al-Muaiqly',
    recapTranslationAr: 'Arabe seul',
    recapTranslationEn: 'Anglais',
    recapTranslationFr: 'Français',
    recapTodayTimes: "Heures du jour",

    tabDashboard: 'Accueil',
    tabPrayers: 'Prières',
    tabWeather: 'Météo',
    tabSun: 'Soleil',
    tabMoon: 'Calendriers',
    tabQibla: 'Qibla',
    tabQuran: 'St Coran',

    keepAwakeTitle: 'Écran allumé',
    keepAwakeDesc: "Empêche l'écran de se mettre en veille pendant l'utilisation du Coran.",
    keepAwakeReadingListening: "Pendant l'écoute et la lecture",
    keepAwakeAlways: 'Toujours allumé',
    keepAwakeNever: 'Désactivé (veille normale)',

    nextPrayerLabel: 'PROCHAINE PRIÈRE',
    sunriseEventLabel: 'LEVER DU SOLEIL',
    previousPrayerLabel: 'Prière précédente',
    elapsedLabel: 'écoulé',
    inTimePrefix: 'dans',
    hoursShort: 'h',
    minutesShort: 'min',

    calendarCardTitle: 'CALENDRIERS',
    calendarCardSubtitle: 'Grégorien · Oumm al-Qura (KACST)',
    todayLabel: "Aujourd'hui",
    solarGregorian: 'SOLAIRE / GRÉGORIEN',
    lunarHijri: 'LUNAIRE / HÉGIRIEN',
    weekSchedule: 'SEMAINE EN COURS',

    prayerListTitle: 'HEURES DE PRIÈRE',
    dailyViewSub: 'Temps réel canonique',
    weeklyViewSub: 'Tableau hebdomadaire (7 jours)',
    monthlyViewSub: 'Tableau mensuel complet',
    annualViewSub: 'Éphéméride annuelle (12 mois)',
    viewDay: 'Jour',
    viewWeek: 'Hebdo',
    viewMonth: 'Mois',
    viewYear: 'Annuel',
    soonBadge: 'Bientôt',
    landscapeHint: 'Pivotez pour le plein écran',
    landscapeActive: 'Mode Paysage actif · Vue tableau panoramique',
    landscapeTableBtn: 'Tableau',
    tableDateCol: 'Date Grég.',
    tableHijriCol: 'Hégirien',

    weatherCardTitle: 'MÉTÉO ACTUELLE',
    weatherUnavailable: 'Données météo indisponibles',
    weatherStale: 'Données météo anciennes',
    weatherEstimated: 'Prévision issue d’un modèle météo',
    details24h: 'Détails',
    feelsLike: 'Ressenti',
    humidity: 'hum.',

    // Marées
    tidesTitle: 'Marées',
    highTide: 'Marée haute',
    lowTide: 'Marée basse',
    springTide: 'Vive-eau',
    neapTide: 'Morte-eau',
    intermediateTide: 'Intermédiaire',
    tidalCoefficient: 'Indice astro.',
    tideRising: 'Montante',
    tideFalling: 'Descendante',
    nextSpringTide: 'Prochaine vive-eau',
    tidesHonestyNote: 'Indice /120 purement astronomique, sans équivalence avec le coefficient officiel d’un port. Les pleines mers suivent les transits lunaires et les basses mers sont interpolées; sans bathymétrie ni constantes harmoniques locales, les horaires peuvent différer sensiblement d’une table portuaire. Aucune hauteur locale mesurée n’est fournie.',
    highTidesLabel: 'Marées hautes',
    lowTidesLabel: 'Marées basses',

    visibleBodiesTitle: 'Astres visibles en direct',
    visibleBodiesSub: 'Au-dessus de l’horizon local · En temps réel',
    filterAll: 'Tous',
    filterPlanetsMoon: 'Planètes & Lune',
    filterStars: 'Étoiles',
    altitudeLabel: 'Alt.',
    azimuthLabel: 'Az.',
    magnitudeLabel: 'Mag.',
    categoryPlanet: 'Planète',
    categoryStar: 'Étoile',
    categoryMoon: 'Lune',
    categorySun: 'Soleil',
    noBodiesVisible: 'Aucun astre majeur au-dessus de l’horizon actuellement',
    bodyAboveHorizon: 'astre au-dessus',
    bodiesAboveHorizon: 'astres au-dessus',

    ephemerisCardTitle: 'ÉPHÉMÉRIDES CÉLESTES',
    sunLabel: 'Soleil',
    moonLabel: 'Lune',
    riseLabel: 'Lever',
    setLabel: 'Coucher',
    dayLengthLabel: 'durée du jour',

    qiblaCompassTitle: 'BOUSSOLE SENSORIELLE DE LA QIBLA',
    fromTrueNorth: 'depuis le Nord géographique',
    alignedMecca: '✓ ALIGNÉ VERS LA MECQUE',
    turnDegree: 'Tournez de',
    turnRight: 'à droite',
    turnLeft: 'à gauche',
    phoneHeading: 'CAP TÉLÉPHONE',
    kaabaDistance: 'DISTANCE STE KAABA',
    hardwareAccuracy: 'PRÉCISION',
    accuracyExcellent: 'Excellente',
    accuracyMedium: 'Moyenne',
    accuracyLow: 'Perturbée',
    tiltPhoneFlat: 'Poser le téléphone à plat',
    calibrateCompassMotion: 'Perturbation : effectuez un 8 dans l\'air',

    settingsTitle: 'Paramètres',
    settingsSubtitle: 'Heures de prière & Préférences',
    applyAndClose: 'Appliquer & Fermer',
    settingsTabLocation: 'Lieu',
    settingsTabPrayers: 'Prières',
    settingsTabTheme: 'Thème',
    settingsTabAudio: 'Adhans',
    settingsTabAbout: 'À propos',
    settingsTabQuran: 'St Coran',
    settingsTabWidgets: 'Widgets',

    aladhanVerificationTitle: 'Vérification Officielle AlAdhan',
    aladhanVerificationSub: 'Contrôle de concordance avec l’API AlAdhan v1',
    aladhanExactMatch: 'Concordance parfaite (0 min)',
    aladhanSlightDiff: 'Conforme (écart mineur ≤ 2 min)',
    aladhanDivergent: 'Écart détecté (> 2 min)',
    aladhanOffline: 'Mode hors-ligne autonome',
    aladhanLocalHeader: 'Wal-Asr (Local)',
    aladhanApiHeader: 'AlAdhan (En ligne)',
    aladhanDiffHeader: 'Écart',
    aladhanSyncBtn: 'Vérifier maintenant',
    aladhanSyncing: 'Vérification...',
    aladhanLastSync: 'Dernier contrôle',
    aladhanMethodServer: 'Méthode API',
  },

  en: {
    languageName: 'English',
    isRTL: false,
    salam: 'Peace be upon you',
    salamTranslation: 'And the mercy of Allah and His blessings.',
    welcomeTitle: 'Welcome',
    welcomeSubtitle: 'A seamless harmony of celestial mechanics, canonical prayer times, and weather.',
    surahAsrBadge: 'Surah Al-’Asr · The Time (103)',
    surahAsrArabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\nوَالْعَصْرِ ﴿١﴾ إِنَّ الْإِنْسَانَ لَفِي خُسْرٍ ﴿٢﴾ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ ﴿٣﴾',
    surahAsrTranslation: '"By Time, indeed mankind is in loss, except for those who have believed and done righteous deeds and advised each other to truth and advised each other to patience."',
    surahAsrReflection: 'The inspiration of Wal-asr: honoring every fleeting moment, guarding our prayers, and aligning our lives with celestial time.',
    featureOfflineTitle: '100% Offline & Accurate',
    featureOfflineDesc: 'Pure mathematical algorithms running locally without third-party servers.',
    featurePrivacyTitle: 'Private & Ad-Free',
    featurePrivacyDesc: 'No tracking, no accounts, and no personal data collected.',
    continue: 'Continue',
    back: 'Back',
    skip: 'Skip',
    stepLocationTitle: 'Your Location',
    stepLocationDesc: 'Essential for calculating exact solar zenith angles and prayer timings.',
    whereAreYouTitle: 'Where are you?',
    whereAreYouDesc: 'Prayer times depend on where you are. Your coordinates are encrypted on this device and never leave it.',
    manualLocationTitle: 'Manual Location',
    manualLocationDesc: 'Search and tap a result to finish — or enter latitude and longitude below and tap Continue.',
    searchCityLabel: 'Search a city or address',
    searchCityPlaceholder: 'e.g. Cairo, London, zip code...',
    searchCityCaption: 'OpenStreetMap (Nominatim) results. Use with respect – not for bulk geocoding.',
    decimalCoordsLabel: 'Decimal coordinates',
    latitudePlaceholder: 'Latitude',
    longitudePlaceholder: 'Longitude',
    coordErrorLat: 'Invalid latitude (must be between -90 and 90)',
    coordErrorLng: 'Invalid longitude (must be between -180 and 180)',
    selectedLocationLabel: 'Selected location',
    noResultsFound: 'No results found for this search',
    useGpsBtn: 'Use My GPS Location',
    detectingGps: 'Acquiring satellite fix...',
    gpsDetected: 'Satellite location locked',
    orChooseCity: 'Or choose a reference city',
    stepMethodTitle: 'Calculation Convention',
    stepMethodDesc: 'Select the calculation authority recognized in your country or region.',
    stepJurisprudenceTitle: 'Jurisprudence & Prayer Times',
    stepJurisprudenceDesc: 'The calculation method is automatically tailored to your location. Select your Asr Madhab.',
    madhabTitle: 'Juridical School (Asr Prayer)',
    madhabSectionSub: 'Sets Asr entry time based on the shadow length rule',
    madhabStandard: "Standard (Shafi'i, Maliki, Hanbali)",
    madhabStandardDesc: 'Shadow length equals object height (majority of countries).',
    madhabHanafi: 'Hanafi',
    madhabHanafiDesc: 'Shadow length equals twice object height (Turkey, South Asia).',
    autoMethodRecommendedPrefix: 'Auto-recommended',
    customMethodToggleExpand: 'Change method (for specific mosque or rule)...',
    customMethodToggleCollapse: 'Hide other calculation methods',
    prayerFajr: 'Fajr',
    prayerSunrise: 'Sunrise',
    prayerDhuhr: 'Dhuhr',
    prayerAsr: 'Asr',
    prayerMaghrib: 'Maghrib',
    prayerIsha: 'Isha',
    notifPromptTitle: 'Notify you at prayer times?',
    notifPromptDesc: 'Be notified at each prayer time with the Adhan or a gentle reminder tone.',
    notifYesBtn: 'Yes, notify me',
    notifNotNowBtn: 'Not now',
    notifGrantedNote: '✓ Notifications enabled',
    stepReadyTitle: "You're All Set",
    stepReadyDesc: 'Your prayer times, Qibla compass, and celestial ephemeris are ready.',
    startBtn: 'Start Using Wal-asr',

    // Step 4 – Adhan & Notifications
    stepAdhanTitle: 'Adhan & Notifications',
    stepAdhanDesc: 'Default settings, customizable at any time in Settings.',
    adhanVoiceSectionTitle: 'Adhan Voice',
    adhanVoiceSectionSub: 'Select the melody played when prayer time begins',
    adhanMakkahTitle: 'Makkah (Al-Masjid Al-Haram)',
    adhanMakkahSub: 'Majestic call from the Grand Mosque',
    adhanMadinahTitle: 'Madinah (Masjid An-Nabawi)',
    adhanMadinahSub: "Serene tones from the Prophet's Mosque",
    adhanQudsTitle: 'Al-Quds (Al-Aqsa Mosque)',
    adhanQudsSub: 'Traditional Palestinian melody',
    adhanAbdulBasitTitle: 'Egypt (Sheikh Abdul Basit)',
    adhanAbdulBasitSub: 'Warm traditional Egyptian Maqam',
    adhanBeepTitle: 'Phone ringtone (default)',
    adhanBeepSub: 'Standard device system notification tone',
    preReminderSectionTitle: 'Pre-Prayer Reminder',
    preReminderSectionSub: 'Early notification to prepare ablutions and walk to the mosque',
    preReminderExact: '0 min',
    preReminder5: '5 min',
    preReminder10: '10 min',
    preReminder15: '15 min',
    preReminder20: '20 min',
    statusBarSectionTitle: 'Status Bar Notification',
    statusBarSectionSub: 'Keep upcoming prayer & countdown live in your notification drawer',
    statusBarEnableTitle: 'Enable Live Notification (Recommended)',
    statusBarEnableDesc: 'Shows upcoming prayer countdown live even on lock screen',
    audioPreviewPlay: 'Listen',
    audioPreviewStop: 'Stop',

    // Step 6 – Appearance & Screen
    stepAppearanceTitle: 'Appearance & Screen',
    stepAppearanceDesc: 'Customize visual theme and screen keep-awake settings for prayer and recitation.',
    themeSectionTitle: 'Visual Theme',
    themeSectionSub: 'Choose your preferred visual style',
    themeAutoTitle: 'System Default (Auto)',
    themeAutoDesc: 'Follows device system dark/light mode',
    themeDarkTitle: 'Dark Mode (Recommended)',
    themeDarkDesc: 'Deep emerald & night friendly aesthetic',
    themeLightTitle: 'Light Mode',
    themeLightDesc: 'Crisp light background',
    screenSectionTitle: 'Screen Keep-Awake',
    screenSectionSub: 'Prevent screen from sleeping during Quran reading & listening',
    screenReadingTitle: 'During Reading & Listening (Recommended)',
    screenReadingDesc: 'Active only inside Quran reader and audio player',
    screenAlwaysTitle: 'Always (when app is open)',
    screenAlwaysDesc: 'Keeps screen awake on all screens',
    screenNeverTitle: 'Normal (system timeout)',
    screenNeverDesc: 'Screen turns off according to Android lock timer',

    // Step 7 – Holy Quran
    stepQuranTitle: 'Holy Quran & Recitation',
    stepQuranDesc: 'Choose your preferred reciter for listening, and the translation language for the Holy Quran.',
    reciterSectionTitle: 'Favorite Reciter',
    reciterSectionSub: 'Default voice for listening to surahs and verses',
    reciterMisharyName: 'Mishary Rashid Alafasy',
    reciterMisharySub: 'Melodious, clear and expressive (Recommended)',
    reciterAbdulBasitName: 'Abdul Basit Abdus Samad',
    reciterAbdulBasitSub: 'Legendary Egyptian Murattal',
    reciterHusaryName: 'Mahmoud Khalil Al-Husary',
    reciterHusarySub: 'World reference in Tajweed',
    reciterGhamdiName: 'Saad Al-Ghamdi',
    reciterGhamdiSub: 'Smooth and soothing recitation',
    reciterMinshawiName: 'Mohamed Siddiq El-Minshawi',
    reciterMinshawiSub: 'Profound spiritual elevation',
    reciterMuaiqlyName: 'Maher Al-Muaiqly',
    reciterMuaiqlySub: 'Imam of the Grand Mosque of Makkah',
    translationSectionTitle: 'Translation Display',
    translationSectionSub: 'Choose your preferred translation alongside the Arabic text',
    translationFrTitle: 'French & Arabic',
    translationFrDesc: 'Full French translation under each verse (Hamidullah)',
    translationEnTitle: 'English & Arabic',
    translationEnDesc: 'Standard English translation (Saheeh International)',
    translationArTitle: 'Arabic Only (Pure Mushaf)',
    translationArDesc: 'Sacred Arabic text in Uthmani script without translation',

    // Step 8 – Recap
    recapNotifLabel: 'Notifications',
    recapAdhanLabel: 'Adhan & Reminder',
    recapStatusBarLabel: 'Status Bar',
    recapThemeLabel: 'Theme',
    recapScreenLabel: 'Keep Awake',
    recapQuranLabel: 'Holy Quran',
    recapQiblaLabel: 'Qibla Compass',
    recapQiblaValue: 'GNSS Sensors & WGS84 3D',
    recapNotifEnabled: 'Enabled (Adhan & Reminders)',
    recapNotifDisabled: 'Disabled',
    recapStatusBarEnabled: 'Enabled (Live)',
    recapStatusBarDisabled: 'Disabled',
    recapThemeAuto: 'System Default',
    recapThemeDark: 'Dark Mode',
    recapThemeLight: 'Light Mode',
    recapScreenReading: 'During Reading & Listening',
    recapScreenAlways: 'Always',
    recapScreenNever: 'System timeout',
    recapAdhanMakkah: 'Makkah',
    recapAdhanMadinah: 'Madinah',
    recapAdhanQuds: 'Al-Quds',
    recapAdhanAbdulBasit: 'Abdul Basit',
    recapAdhanBeep: 'Phone ringtone',
    recapReminderExact: 'Exact time',
    recapQuranMishary: 'Mishary Alafasy',
    recapQuranAbdulBasit: 'Abdul Basit',
    recapQuranHusary: 'Al-Husary',
    recapQuranGhamdi: 'Saad Al-Ghamdi',
    recapQuranMinshawi: 'El-Minshawi',
    recapQuranMuaiqly: 'Al-Muaiqly',
    recapTranslationAr: 'Arabic only',
    recapTranslationEn: 'English',
    recapTranslationFr: 'French',
    recapTodayTimes: "Today's Times",

    tabDashboard: 'Home',
    tabPrayers: 'Prayers',
    tabWeather: 'Weather',
    tabSun: 'Sun',
    tabMoon: 'Calendars',
    tabQibla: 'Qibla',
    tabQuran: 'Holy Quran',

    keepAwakeTitle: 'Screen Awake',
    keepAwakeDesc: 'Prevents the screen from sleeping during Quran usage.',
    keepAwakeReadingListening: 'During reading & listening',
    keepAwakeAlways: 'Always awake',
    keepAwakeNever: 'Disabled (standard sleep)',

    nextPrayerLabel: 'NEXT PRAYER',
    sunriseEventLabel: 'SUNRISE',
    previousPrayerLabel: 'Previous prayer',
    elapsedLabel: 'elapsed',
    inTimePrefix: 'in',
    hoursShort: 'h',
    minutesShort: 'min',

    calendarCardTitle: 'CALENDARS',
    calendarCardSubtitle: 'Gregorian · Umm al-Qura (KACST)',
    todayLabel: 'Today',
    solarGregorian: 'SOLAR / GREGORIAN',
    lunarHijri: 'LUNAR / HIJRI',
    weekSchedule: 'CURRENT WEEK',

    prayerListTitle: 'PRAYER TIMES',
    dailyViewSub: 'Real-time canonical schedule',
    weeklyViewSub: 'Weekly table (7 days)',
    monthlyViewSub: 'Complete monthly timetable',
    annualViewSub: 'Annual ephemeris (12 months)',
    viewDay: 'Day',
    viewWeek: 'Week',
    viewMonth: 'Month',
    viewYear: 'Annual',
    soonBadge: 'Soon',
    landscapeHint: 'Rotate for fullscreen table',
    landscapeActive: 'Landscape Mode Active · Panoramic View',
    landscapeTableBtn: 'Table',
    tableDateCol: 'Greg. Date',
    tableHijriCol: 'Hijri Date',

    weatherCardTitle: 'CURRENT WEATHER',
    weatherUnavailable: 'Weather data unavailable',
    weatherStale: 'Weather data is outdated',
    weatherEstimated: 'Weather model forecast',
    details24h: 'Details',
    feelsLike: 'Feels like',
    humidity: 'hum.',

    // Tides
    tidesTitle: 'Tides',
    highTide: 'High tide',
    lowTide: 'Low tide',
    springTide: 'Spring tide',
    neapTide: 'Neap tide',
    intermediateTide: 'Intermediate',
    tidalCoefficient: 'Relative index',
    tideRising: 'Rising',
    tideFalling: 'Falling',
    nextSpringTide: 'Next spring tide',
    tidesHonestyNote: 'The /120 value is a purely astronomical index, not an official port coefficient. High tides follow lunar transits and low tides are interpolated; without local bathymetry or harmonic constants, times can differ substantially from a port tide table. No measured local heights are provided.',
    highTidesLabel: 'High tides',
    lowTidesLabel: 'Low tides',

    visibleBodiesTitle: 'Live Visible Celestial Bodies',
    visibleBodiesSub: 'Above local horizon · Real-time',
    filterAll: 'All',
    filterPlanetsMoon: 'Planets & Moon',
    filterStars: 'Stars',
    altitudeLabel: 'Alt.',
    azimuthLabel: 'Az.',
    magnitudeLabel: 'Mag.',
    categoryPlanet: 'Planet',
    categoryStar: 'Star',
    categoryMoon: 'Moon',
    categorySun: 'Sun',
    noBodiesVisible: 'No major celestial bodies above horizon currently',
    bodyAboveHorizon: 'body above',
    bodiesAboveHorizon: 'bodies above',

    ephemerisCardTitle: 'CELESTIAL EPHEMERIS',
    sunLabel: 'Sun',
    moonLabel: 'Moon',
    riseLabel: 'Rise',
    setLabel: 'Set',
    dayLengthLabel: 'day length',

    qiblaCompassTitle: 'SENSORY QIBLA COMPASS',
    fromTrueNorth: 'from true geographic North',
    alignedMecca: '✓ ALIGNED TOWARDS MECCA',
    turnDegree: 'Turn',
    turnRight: 'right',
    turnLeft: 'left',
    phoneHeading: 'DEVICE HEADING',
    kaabaDistance: 'HOLY KAABA DISTANCE',
    hardwareAccuracy: 'ACCURACY',
    accuracyExcellent: 'Excellent',
    accuracyMedium: 'Medium',
    accuracyLow: 'Disturbed',
    tiltPhoneFlat: 'Hold phone flat for best accuracy',
    calibrateCompassMotion: 'Magnetic interference: move phone in figure-8',

    settingsTitle: 'Settings',
    settingsSubtitle: 'Prayer Times & Preferences',
    applyAndClose: 'Apply & Close',
    settingsTabLocation: 'Location',
    settingsTabPrayers: 'Prayers',
    settingsTabTheme: 'Theme',
    settingsTabAudio: 'Adhans',
    settingsTabAbout: 'About',
    settingsTabQuran: 'Quran',
    settingsTabWidgets: 'Widgets',

    aladhanVerificationTitle: 'Official AlAdhan Verification',
    aladhanVerificationSub: 'Compliance check against AlAdhan API v1',
    aladhanExactMatch: 'Exact match (0 min)',
    aladhanSlightDiff: 'Compliant (minor diff ≤ 2 min)',
    aladhanDivergent: 'Difference detected (> 2 min)',
    aladhanOffline: 'Autonomous offline mode',
    aladhanLocalHeader: 'Wal-Asr (Local)',
    aladhanApiHeader: 'AlAdhan (Online)',
    aladhanDiffHeader: 'Diff',
    aladhanSyncBtn: 'Verify now',
    aladhanSyncing: 'Verifying...',
    aladhanLastSync: 'Last check',
    aladhanMethodServer: 'API Method',
  },

  ar: {
    languageName: 'العربية',
    isRTL: true,
    salam: 'السلام عليكم ورحمة الله تعالى وبركاته',
    salamTranslation: 'تحية الإسلام المباركة الطيبة، نسأل الله لكم القبول والتوفيق.',
    welcomeTitle: 'مرحباً بك',
    welcomeSubtitle: 'تناغم دقيق بين الميكانيكا الفلكية، مواقيت الصلاة الشرعية، والطقس الحي.',
    surahAsrBadge: 'سُورَةُ الْعَصْرِ · مَكِّيَّة (١٠٣)',
    surahAsrArabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\nوَالْعَصْرِ ﴿١﴾ إِنَّ الْإِنْسَانَ لَفِي خُسْرٍ ﴿٢﴾ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ ﴿٣﴾',
    surahAsrTranslation: '« قسمٌ جليل بالزمن تبياناً لقيمته، وتذكيراً بفلاح الإيمان والعمل الصالح والتواصي بالحق والصبر. »',
    surahAsrReflection: 'جوهر وَالْعَصْرِ : عمارة الوقت بطاعة الله، والمحافظة على الصلوات في أوقاتها المحددة.',
    featureOfflineTitle: '١٠٠٪ دون اتصال وفائق الدقة',
    featureOfflineDesc: 'حسابات فلكية ورياضية محلية ومستقلة تماماً دون الحاجة لخوادم.',
    featurePrivacyTitle: 'خصوصية تامة وبلا إعلانات',
    featurePrivacyDesc: 'لا جمع للبيانات ولا تتبع على الإطلاق، خصوصيتك مصانة.',
    continue: 'متابعة',
    back: 'رجوع',
    skip: 'تخطي',
    stepLocationTitle: 'تحديد الموقع الجغرافي',
    stepLocationDesc: 'ضروري لتحديد زوايا الشمس بدقة متناهية وحساب مواقيت الصلاة الشرعية.',
    whereAreYouTitle: 'أين أنت ؟',
    whereAreYouDesc: 'تعتمد مواقيت الصلاة على مكان تواجدك. إحداثياتك مشفرة على هذا الجهاز ولا تغادره أبداً.',
    manualLocationTitle: 'تحديد الموقع يدوياً',
    manualLocationDesc: 'ابحث واضغط على أي نتيجة للاختيار – أو أدخل خط العرض وخط الطول أدناه ثم اضغط متابعة.',
    searchCityLabel: 'البحث عن مدينة أو عنوان',
    searchCityPlaceholder: 'مثلاً: القاهرة، لندن، الرمز البريدي...',
    searchCityCaption: 'نتائج OpenStreetMap (Nominatim). للاستخدام الشخصي – ليس للترميز الجغرافي المجمع.',
    decimalCoordsLabel: 'الإحداثيات العشرية',
    latitudePlaceholder: 'خط العرض',
    longitudePlaceholder: 'خط الطول',
    coordErrorLat: 'خط عرض غير صالح (يجب أن يكون بين 90- و 90)',
    coordErrorLng: 'خط طول غير صالح (يجب أن يكون بين 180- و 180)',
    selectedLocationLabel: 'الموقع المختار',
    noResultsFound: 'لم يتم العثور على نتائج لهذا البحث',
    useGpsBtn: 'تحديد موقعي عبر GPS',
    detectingGps: 'جارٍ البحث عن إشارة الأقمار الصناعية...',
    gpsDetected: 'تم تثبيت الموقع عبر الأقمار الصناعية بنجاح',
    orChooseCity: 'أو اختر مدينة من المدن المعتمدة',
    stepMethodTitle: 'الهيئة الفلكية المعتمدة',
    stepMethodDesc: 'اختر طريقة الحساب المعتمدة في بلدك أو منطقتك الجغرافية.',
    stepJurisprudenceTitle: 'الفقه ومواقيت الصلاة',
    stepJurisprudenceDesc: 'تم ضبط طريقة الحساب تلقائياً لتناسب منطقتك، مع اختيار مذهبك لصلاة العصر.',
    madhabTitle: 'المذهب الفقهي (صلاة العصر)',
    madhabSectionSub: 'يحدد وقت دخول صلاة العصر بناءً على طول ظل الشيء',
    madhabStandard: 'الجمهور (الشافعي، المالكي، الحنبلي)',
    madhabStandardDesc: 'ظل الشيء مثله (المعتمد في غالب العالم الإسلامي).',
    madhabHanafi: 'الحنفي',
    madhabHanafiDesc: 'ظل الشيء مثليه (تركيا، شبه القارة الهندية).',
    autoMethodRecommendedPrefix: 'موصى به تلقائياً',
    customMethodToggleExpand: 'تعديل لطريقة خاصة أو مسجد محدد...',
    customMethodToggleCollapse: 'طي خيارات الطرق الأخرى',
    prayerFajr: 'الفجر',
    prayerSunrise: 'الشروق',
    prayerDhuhr: 'الظهر',
    prayerAsr: 'العصر',
    prayerMaghrib: 'المغرب',
    prayerIsha: 'العشاء',
    notifPromptTitle: 'هل ترغب في تنبيهك عند دخول وقت الصلاة ؟',
    notifPromptDesc: 'تنبيه عند دخول وقت كل صلاة بالأذان أو بإشعار لطيف، وفق ما يناسبك.',
    notifYesBtn: 'نعم، قم بتنبيهي',
    notifNotNowBtn: 'ليس الآن',
    notifGrantedNote: '✓ تم تفعيل التنبيهات',
    stepReadyTitle: 'تم إعداد كل شيء بنجاح',
    stepReadyDesc: 'مواقيت الصلاة، بوصلة القبلة الحساسة، والبيانات الفلكية جاهزة الآن.',
    startBtn: 'الدخول إلى التطبيق',

    // Step 4 – Adhan & Notifications
    stepAdhanTitle: 'الأذان والتنبيهات',
    stepAdhanDesc: 'إعدادات افتراضية، قابلة للتعديل في أي وقت من الإعدادات.',
    adhanVoiceSectionTitle: 'مؤذن الصلاة',
    adhanVoiceSectionSub: 'اختر الصوت الذي سيرفع عند دخول أوقات الصلوات',
    adhanMakkahTitle: 'مكة المكرمة (المسجد الحرام)',
    adhanMakkahSub: 'صوت جليل ومهيب من الحرم المكي',
    adhanMadinahTitle: 'المدينة المنورة (المسجد النبوي)',
    adhanMadinahSub: 'سكينة ونفحات إيمانية من مدينة رسول الله',
    adhanQudsTitle: 'القدس الشريف (المسجد الأقصى)',
    adhanQudsSub: 'أذان مقدسي فلسطيني أصيل',
    adhanAbdulBasitTitle: 'مصر (الشيخ عبد الباسط)',
    adhanAbdulBasitSub: 'مقام مصري أصيل وخاشع',
    adhanBeepTitle: 'نغمة الهاتف (الافتراضية)',
    adhanBeepSub: 'صوت إشعار النظام الافتراضي لجهازك',
    preReminderSectionTitle: 'التنبيه المسبق',
    preReminderSectionSub: 'إشعار استباقي للاستعداد والوضوء والذهاب للمسجد',
    preReminderExact: '٠ د',
    preReminder5: '٥ د',
    preReminder10: '١٠ د',
    preReminder15: '١٥ د',
    preReminder20: '٢٠ د',
    statusBarSectionTitle: 'إشعار شريط الحالة',
    statusBarSectionSub: 'متابعة الصلاة القادمة والوقت المتبقي في شريط الإشعارات بدون فتح التطبيق',
    statusBarEnableTitle: 'تفعيل الإشعار الدائم (موصى به)',
    statusBarEnableDesc: 'يُظهر الصلاة التالية والعد التنازلي المباشر حتى على شاشة القفل',
    audioPreviewPlay: 'استماع',
    audioPreviewStop: 'إيقاف',

    // Step 6 – Appearance & Screen
    stepAppearanceTitle: 'المظهر وسكون الشاشة',
    stepAppearanceDesc: 'اختر مظهر التطبيق وسلوك إبقاء الشاشة مضاءة أثناء التلاوة والاستماع.',
    themeSectionTitle: 'المظهر والثيم البصري',
    themeSectionSub: 'اختر المظهر المفضل للتطبيق وفق إضاءة محيطك',
    themeAutoTitle: 'تلقائي (حسب النظام)',
    themeAutoDesc: 'يتبع وضع النظام الداكن أو الفاتح تلقائياً',
    themeDarkTitle: 'الوضع الداكن (موصى به)',
    themeDarkDesc: 'مريح للعين وموفر للطاقة في الليل',
    themeLightTitle: 'الوضع الفاتح',
    themeLightDesc: 'مظهر ناصع ومشرق لبيئات العمل المضيئة',
    screenSectionTitle: 'إبقاء الشاشة مضاءة',
    screenSectionSub: 'منع إطفاء الشاشة تلقائياً أثناء قراءة القرآن أو التلاوة',
    screenReadingTitle: 'أثناء القراءة والاستماع (موصى به)',
    screenReadingDesc: 'تبقى الشاشة مضاءة فقط في مصحف القرآن ومشغل التلاوة',
    screenAlwaysTitle: 'دائماً أثناء استخدام التطبيق',
    screenAlwaysDesc: 'لا تنطفئ الشاشة طالما التطبيق معروض أمامك',
    screenNeverTitle: 'عادي (حسب إعدادات الهاتف)',
    screenNeverDesc: 'تخضع الشاشة لمهلة القفل التلقائي لهاتفك',

    // Step 7 – Holy Quran
    stepQuranTitle: 'القرآن الكريم والتلاوة',
    stepQuranDesc: 'اختر قارئك المفضل للاستماع، ولغة ترجمة معاني الآيات في المصحف الشريف.',
    reciterSectionTitle: 'القارئ المفضل',
    reciterSectionSub: 'الصوت المعتمد لتلاوة السور والآيات الكريمة',
    reciterMisharyName: 'مشاري بن راشد العفاسي',
    reciterMisharySub: 'تلاوة عذبة وخاشعة ومعبرة (موصى به)',
    reciterAbdulBasitName: 'عبد الباسط عبد الصمد',
    reciterAbdulBasitSub: 'المرتل المصري التاريخي ذو النبرة الخاشعة',
    reciterHusaryName: 'محمود خليل الحصري',
    reciterHusarySub: 'شيخ عموم المقارئ وإتقان أحكام التجويد',
    reciterGhamdiName: 'سعد الغامدي',
    reciterGhamdiSub: 'قراءة هادئة وسلسة تبعث السكينة',
    reciterMinshawiName: 'محمد صديق المنشاوي',
    reciterMinshawiSub: 'صوت شجي يفيض بالروحانية والخشوع',
    reciterMuaiqlyName: 'ماهر المعيقلي',
    reciterMuaiqlySub: 'إمام الحرم المكي الشريف',
    translationSectionTitle: 'عرض الترجمة والتفسير',
    translationSectionSub: 'حدد لغة معاني الآيات في المصحف أو القراءة بالنص العربي فقط',
    translationFrTitle: 'الفرنسية والعربية',
    translationFrDesc: 'ترجمة معاني الآيات باللغة الفرنسية (الشيخ حميد الله)',
    translationEnTitle: 'الإنجليزية والعربية',
    translationEnDesc: 'ترجمة معاني الآيات باللغة الإنجليزية (صحيح إنترناشونال)',
    translationArTitle: 'النص القرآني العربي فقط',
    translationArDesc: 'قراءة بالمصحف الشريف بالرسم العثماني دون ترجمة',

    // Step 8 – Recap
    recapNotifLabel: 'التنبيهات',
    recapAdhanLabel: 'صوت الأذان والتذكير',
    recapStatusBarLabel: 'إشعار شريط الحالة',
    recapThemeLabel: 'المظهر',
    recapScreenLabel: 'سكون الشاشة',
    recapQuranLabel: 'القرآن الكريم',
    recapQiblaLabel: 'بوصلة القبلة',
    recapQiblaValue: 'مستشعرات GNSS الفلكية',
    recapNotifEnabled: 'مفعلة (الأذان والتذكير)',
    recapNotifDisabled: 'معطلة',
    recapStatusBarEnabled: 'مفعل (عرض متواصل)',
    recapStatusBarDisabled: 'معطل',
    recapThemeAuto: 'تلقائي (حسب النظام)',
    recapThemeDark: 'الوضع الداكن',
    recapThemeLight: 'الوضع الفاتح',
    recapScreenReading: 'أثناء القراءة والاستماع',
    recapScreenAlways: 'دائماً',
    recapScreenNever: 'حسب النظام',
    recapAdhanMakkah: 'مكة المكرمة',
    recapAdhanMadinah: 'المدينة المنورة',
    recapAdhanQuds: 'القدس الشريف',
    recapAdhanAbdulBasit: 'الشيخ عبد الباسط',
    recapAdhanBeep: 'نغمة الهاتف',
    recapReminderExact: 'في الوقت',
    recapQuranMishary: 'مشاري العفاسي',
    recapQuranAbdulBasit: 'عبد الباسط عبد الصمد',
    recapQuranHusary: 'محمود خليل الحصري',
    recapQuranGhamdi: 'سعد الغامدي',
    recapQuranMinshawi: 'محمد المنشاوي',
    recapQuranMuaiqly: 'ماهر المعيقلي',
    recapTranslationAr: 'العربية فقط',
    recapTranslationEn: 'الإنجليزية',
    recapTranslationFr: 'الفرنسية',
    recapTodayTimes: 'مواقيت اليوم',

    tabDashboard: 'الرئيسية',
    tabPrayers: 'الصلوات',
    tabWeather: 'الطقس',
    tabSun: 'الشمس',
    tabMoon: 'التقاويم',
    tabQibla: 'القبلة',
    tabQuran: 'القرآن الكريم',

    keepAwakeTitle: 'الشاشة',
    keepAwakeDesc: 'منع قفل الشاشة أثناء تصفح أو الاستماع للقرآن الكريم.',
    keepAwakeReadingListening: 'أثناء القراءة والاستماع',
    keepAwakeAlways: 'دائماً مضاءة',
    keepAwakeNever: 'معطل (إغلاق قياسي)',

    nextPrayerLabel: 'الصلاة القادمة',
    sunriseEventLabel: 'شروق الشمس',
    previousPrayerLabel: 'الصلاة السابقة',
    elapsedLabel: 'مضى',
    inTimePrefix: 'خلال',
    hoursShort: 'س',
    minutesShort: 'د',

    calendarCardTitle: 'التقاويم',
    calendarCardSubtitle: 'الميلادي والقمري · تقويم أم القرى الرسمي',
    todayLabel: 'اليوم',
    solarGregorian: 'شمسي / ميلادي',
    lunarHijri: 'قمري / هجري',
    weekSchedule: 'أيام الأسبوع الحالي',

    prayerListTitle: 'مواقيت الصلاة',
    dailyViewSub: 'المواقيت الشرعية اللحظية',
    weeklyViewSub: 'جدول الأسبوع (٧ أيام)',
    monthlyViewSub: 'جدول الشهر الكامل',
    annualViewSub: 'الإمساكية السنوية (١٢ شهراً)',
    viewDay: 'يوم',
    viewWeek: 'أسبوع',
    viewMonth: 'شهر',
    viewYear: 'سنوي',
    soonBadge: 'قريباً',
    landscapeHint: 'قم بتدوير الهاتف للشاشة العريضة',
    landscapeActive: 'وضع الشاشة العريضة مفعّل · جدول بانورامي',
    landscapeTableBtn: 'الجدول',
    tableDateCol: 'التاريخ الميلادي',
    tableHijriCol: 'التاريخ الهجري',

    weatherCardTitle: 'الطقس الحالي',
    weatherUnavailable: 'بيانات الطقس غير متاحة',
    weatherStale: 'بيانات الطقس قديمة',
    weatherEstimated: 'توقعات نموذج الطقس',
    details24h: 'تفاصيل',
    feelsLike: 'الحرارة المحسوسة',
    humidity: 'رطوبة',

    // المد والجزر
    tidesTitle: 'المدّ والجزر',
    highTide: 'المدّ',
    lowTide: 'الجزر',
    springTide: 'مدّ كبير (عالي)',
    neapTide: 'مدّ صغير (محاقي)',
    intermediateTide: 'متوسّط',
    tidalCoefficient: 'مؤشر فلكي نسبي',
    tideRising: 'مدّ صاعد',
    tideFalling: 'جزر هابط',
    nextSpringTide: 'المدّ الكبير القادم',
    tidesHonestyNote: 'القيمة من ١٢٠ مؤشر فلكي نسبي وليست معامل ميناء رسميّاً. تُقارب أوقات المدّ العالي عبور القمر وتُستوفى أوقات الجزر؛ وقد تختلف الأوقات كثيراً عن جداول الموانئ لغياب أعماق السواحل والثوابت التوافقية المحلية. ولا تُعرض ارتفاعات محلية مقاسة.',
    highTidesLabel: 'أوقات المدّ',
    lowTidesLabel: 'أوقات الجزر',

    visibleBodiesTitle: 'الأجرام السماوية الظاهرة مباشرة',
    visibleBodiesSub: 'فوق الأفق المحلي · في الوقت الحقيقي',
    filterAll: 'الكل',
    filterPlanetsMoon: 'الكواكب والقمر',
    filterStars: 'النجوم',
    altitudeLabel: 'الارتفاع',
    azimuthLabel: 'السمت',
    magnitudeLabel: 'القدر',
    categoryPlanet: 'كوكب',
    categoryStar: 'نجم',
    categoryMoon: 'قمر',
    categorySun: 'شمس',
    noBodiesVisible: 'لا توجد أجرام سماوية رئيسية فوق الأفق حالياً',
    bodyAboveHorizon: 'جرم سماوي ظاهر',
    bodiesAboveHorizon: 'أجرام فوق الأفق',

    ephemerisCardTitle: 'الأجرام والظواهر السماوية',
    sunLabel: 'الشمس',
    moonLabel: 'القمر',
    riseLabel: 'الشروق',
    setLabel: 'الغروب',
    dayLengthLabel: 'طول النهار',

    qiblaCompassTitle: 'بوصلة القبلة الفلكية الحسية',
    fromTrueNorth: 'عن الشمال الجغرافي الحقيقي',
    alignedMecca: '✓ باتجاه الكعبة المشرفة بدقة',
    turnDegree: 'أدر الهاتف بمقدار',
    turnRight: 'يميناً',
    turnLeft: 'يساراً',
    phoneHeading: 'وجهة الهاتف',
    kaabaDistance: 'المسافة إلى الكعبة المشرفة',
    hardwareAccuracy: 'دقة المستشعرات',
    accuracyExcellent: 'ممتازة',
    accuracyMedium: 'متوسطة',
    accuracyLow: 'مشوشة',
    tiltPhoneFlat: 'ضع الهاتف بشكل أفقي لدقة أفضل',
    calibrateCompassMotion: 'تشويش مغناطيسي: حرك الهاتف على شكل 8',

    settingsTitle: 'الإعدادات',
    settingsSubtitle: 'مواقيت الصلاة والتفضيلات الشخصية',
    applyAndClose: 'حفظ وإغلاق',
    settingsTabLocation: 'الموقع',
    settingsTabPrayers: 'الصلوات',
    settingsTabTheme: 'المظهر',
    settingsTabAudio: 'الأذان',
    settingsTabQuran: 'القرآن الكريم',
    settingsTabWidgets: 'الويدجت',
    settingsTabAbout: 'حول',

    aladhanVerificationTitle: 'التحقق الرسمي عبر منصة الأذان',
    aladhanVerificationSub: 'مقارنة التوافق اللحظي مع واجهة AlAdhan API v1',
    aladhanExactMatch: 'تطابق تام (٠ دقيقة)',
    aladhanSlightDiff: 'متوافق شرعياً (فارق طفيف ≤ ٢ د)',
    aladhanDivergent: 'اختلاف ملحوظ (> ٢ د)',
    aladhanOffline: 'وضع الحساب المحلي المستقل',
    aladhanLocalHeader: 'وَالْعَصْرِ (محلي)',
    aladhanApiHeader: 'الأذان (الشبكة)',
    aladhanDiffHeader: 'الفارق',
    aladhanSyncBtn: 'تحقق الآن',
    aladhanSyncing: 'جارٍ التحقق...',
    aladhanLastSync: 'آخر فحص',
    aladhanMethodServer: 'طريقة الهيئة',
  },
};

export function getTranslation(lang?: SupportedLanguage): TranslationStrings {
  const code = (lang && ['fr', 'en', 'ar'].includes(lang) ? lang : 'fr') as SupportedLanguage;
  return TRANSLATIONS[code];
}

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/**
 * Converts Western digits (0-9) to Eastern Arabic-Indic digits (٠-٩)
 */
export function toArabicDigits(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return '';
  return String(val).replace(/[0-9]/g, (d) => ARABIC_DIGITS[+d]);
}

export function formatQuranReference(
  surahNumber: string | number,
  ayahNumber: string | number,
  isRTL: boolean = false
): string {
  const reference = `${surahNumber}:${ayahNumber}`;
  return isRTL ? `\u2066${toArabicDigits(reference)}\u2069` : reference;
}

/**
 * Formats a number or string with digits based on language or RTL mode
 */
export function formatDigits(val: string | number | null | undefined, isRTL: boolean = false): string {
  if (val === null || val === undefined) return '';
  return isRTL ? toArabicDigits(val) : String(val);
}

/**
 * Formats a coordinate or DMS angle string with strict LTR isolation for Arabic/RTL contexts.
 * Prevents bidi reordering where negative/positive signs and degree/minute/second symbols get inverted.
 */
export function formatDmsString(dms: string | null | undefined, isRTL: boolean = false): string {
  if (!dms) return '';
  if (!isRTL) return dms;
  const arabicDigits = toArabicDigits(dms);
  return `\u200E\u2066${arabicDigits}\u2069\u200E`;
}

/**
 * Localized Moon Phase Name
 */
export function getMoonPhaseName(code?: string | null, lang: SupportedLanguage = 'fr'): string {
  if (!code) return lang === 'ar' ? 'أحدب متزايد' : lang === 'en' ? 'Waxing Gibbous' : 'Lune gibbeuse croissante';

  if (lang === 'ar') {
    switch (code) {
      case 'NEW_MOON': return 'محاق';
      case 'WAXING_CRESCENT': return 'هلال متزايد';
      case 'FIRST_QUARTER': return 'التربيع الأول';
      case 'WAXING_GIBBOUS': return 'أحدب متزايد';
      case 'FULL_MOON': return 'بدر';
      case 'WANING_GIBBOUS': return 'أحدب متناقص';
      case 'LAST_QUARTER': return 'التربيع الأخير';
      case 'WANING_CRESCENT': return 'هلال متناقص';
      default: return 'أحدب متزايد';
    }
  }

  if (lang === 'en') {
    switch (code) {
      case 'NEW_MOON': return 'New Moon';
      case 'WAXING_CRESCENT': return 'Waxing Crescent';
      case 'FIRST_QUARTER': return 'First Quarter';
      case 'WAXING_GIBBOUS': return 'Waxing Gibbous';
      case 'FULL_MOON': return 'Full Moon';
      case 'WANING_GIBBOUS': return 'Waning Gibbous';
      case 'LAST_QUARTER': return 'Last Quarter';
      case 'WANING_CRESCENT': return 'Waning Crescent';
      default: return 'Waxing Gibbous';
    }
  }

  // French default
  switch (code) {
    case 'NEW_MOON': return 'Nouvelle lune';
    case 'WAXING_CRESCENT': return 'Premier croissant';
    case 'FIRST_QUARTER': return 'Premier quartier';
    case 'WAXING_GIBBOUS': return 'Lune gibbeuse croissante';
    case 'FULL_MOON': return 'Pleine lune';
    case 'WANING_GIBBOUS': return 'Lune gibbeuse décroissante';
    case 'LAST_QUARTER': return 'Dernier quartier';
    case 'WANING_CRESCENT': return 'Dernier croissant';
    default: return 'Lune gibbeuse croissante';
  }
}

/**
 * Localized Zodiac Sign Name
 */
export function getZodiacName(sign?: string | null, lang: SupportedLanguage = 'fr'): string {
  if (!sign) return '';
  const s = sign.toLowerCase();

  const AR_ZODIAC: Record<string, string> = {
    bélier: 'الحمل',
    taureau: 'الثور',
    gémeaux: 'الجوزاء',
    cancer: 'السرطان',
    lion: 'الأسد',
    vierge: 'العذراء',
    balance: 'الميزان',
    scorpion: 'العقرب',
    sagittaire: 'القوس',
    capricorne: 'الجدي',
    verseau: 'الدلو',
    poissons: 'الحوت',
  };

  const EN_ZODIAC: Record<string, string> = {
    bélier: 'Aries',
    taureau: 'Taurus',
    gémeaux: 'Gemini',
    cancer: 'Cancer',
    lion: 'Leo',
    vierge: 'Virgo',
    balance: 'Libra',
    scorpion: 'Scorpio',
    sagittaire: 'Sagittarius',
    capricorne: 'Capricorn',
    verseau: 'Aquarius',
    poissons: 'Pisces',
  };

  if (lang === 'ar') return AR_ZODIAC[s] || sign;
  if (lang === 'en') return EN_ZODIAC[s] || sign;
  return sign;
}

/**
 * Localized Solar Twilight / Current Phase Name
 */
export function getSolarPhaseName(phase?: string | null, lang: SupportedLanguage = 'fr'): string {
  if (!phase) return lang === 'ar' ? 'نهار جاري' : lang === 'en' ? 'Daytime' : 'Journée en cours';
  const p = phase.toLowerCase();

  if (lang === 'ar') {
    if (p.includes('jour')) return 'نهار جاري';
    if (p.includes('civil')) return 'شفق مدني';
    if (p.includes('nautique')) return 'شفق بحري';
    if (p.includes('astronomique') && p.includes('crépuscule')) return 'شفق فلكي';
    if (p.includes('nuit')) return 'ليل فلكي';
    return phase;
  }

  if (lang === 'en') {
    if (p.includes('jour')) return 'Daytime';
    if (p.includes('civil')) return 'Civil Twilight';
    if (p.includes('nautique')) return 'Nautical Twilight';
    if (p.includes('astronomique') && p.includes('crépuscule')) return 'Astronomical Twilight';
    if (p.includes('nuit')) return 'Astronomical Night';
    return phase;
  }

  return phase;
}

/**
 * Localized Weather Condition Description.
 * Accepte un code OWM (200–804) ou un libellé (français, anglais, arabe, y compris d'anciennes valeurs en cache).
 * Les précipitations faibles sont toujours « Pluie fine » / « Light rain » / « مطر خفيف » :
 * le mot « bruine » n'est jamais affiché (il ne convient pas à tous les climats).
 */
export function getWeatherConditionDesc(
  descOrCode?: string | number | null,
  lang: SupportedLanguage = 'fr',
  isDay: boolean = true
): string {
  if (descOrCode === null || descOrCode === undefined) {
    return lang === 'ar' ? 'سماء صافية' : lang === 'en' ? 'Clear' : 'Ciel dégagé';
  }

  const str = String(descOrCode).toLowerCase();

  if (typeof descOrCode === 'number' || /^\d+$/.test(str)) {
    const code = Number(descOrCode);

    if (code === 800) return isDay ? (lang === 'ar' ? 'مشمس' : lang === 'en' ? 'Sunny' : 'Ensoleillé') : (lang === 'ar' ? 'سماء صافية' : lang === 'en' ? 'Clear night' : 'Nuit claire');
    if (code === 801) return lang === 'ar' ? (isDay ? 'صحو جزئي' : 'قليل الغيوم') : lang === 'en' ? 'Few clouds' : 'Peu nuageux';
    if (code === 802) return isDay ? (lang === 'ar' ? 'غائم جزئياً' : lang === 'en' ? 'Partly sunny' : 'Éclaircies') : (lang === 'ar' ? 'غائم جزئياً' : lang === 'en' ? 'Partly cloudy' : 'Partiellement nuageux');
    if (code === 803) return lang === 'ar' ? 'غائم بدرجة كبيرة' : lang === 'en' ? 'Mostly cloudy' : 'Très nuageux';
    if (code === 804) return lang === 'ar' ? 'غائم كلياً' : lang === 'en' ? 'Overcast' : 'Couvert';
    if (code === 741) return lang === 'ar' ? 'ضباب' : lang === 'en' ? 'Fog' : 'Brouillard';
    if (code === 721) return lang === 'ar' ? 'ضباب جاف' : lang === 'en' ? 'Dry haze' : 'Brume sèche';
    if (code === 761 || code === 751) return lang === 'ar' ? 'عوالق ترابية' : lang === 'en' ? 'Dust haze' : 'Brume de poussière';
    if (code >= 700 && code < 800) return lang === 'ar' ? 'ضباب' : lang === 'en' ? 'Fog' : 'Brouillard';
    if (code >= 300 && code < 400) return lang === 'ar' ? 'مطر خفيف' : lang === 'en' ? 'Light rain' : 'Pluie fine';
    if (code === 502) return lang === 'ar' ? 'أمطار غزيرة' : lang === 'en' ? 'Heavy rain' : 'Forte pluie';
    if (code === 511) return lang === 'ar' ? 'مطر متجمد' : lang === 'en' ? 'Freezing rain' : 'Pluie verglaçante';
    if (code === 521) return lang === 'ar' ? 'زخات مطر' : lang === 'en' ? 'Showers' : 'Averses';
    if (code >= 500 && code < 600) return lang === 'ar' ? 'أمطار' : lang === 'en' ? 'Rain' : 'Pluie';
    if (code >= 600 && code < 700) return lang === 'ar' ? 'ثلوج' : lang === 'en' ? 'Snow' : 'Neige';
    if (code >= 200 && code < 300) return lang === 'ar' ? 'عواصف رعدية' : lang === 'en' ? 'Thunderstorm' : 'Orage';
  }

  // Pluie fine verglaçante (avant les filtres génériques)
  if (
    str.includes('pluie fine verglaçante') ||
    str.includes('bruine verglaçante') ||
    str.includes('freezing drizzle') ||
    str.includes('light freezing rain') ||
    str.includes('مطر خفيف متجمد') ||
    str.includes('رذاذ متجمد')
  ) {
    return lang === 'ar' ? 'مطر خفيف متجمد' : lang === 'en' ? 'Light freezing rain' : 'Pluie fine verglaçante';
  }

  // Pluie verglaçante
  if (str.includes('pluie verglaçante') || str.includes('freezing rain') || str.includes('مطر متجمد')) {
    return lang === 'ar' ? 'مطر متجمد' : lang === 'en' ? 'Freezing rain' : 'Pluie verglaçante';
  }

  // Précipitations faibles : toujours « Pluie fine » (anciennes valeurs « bruine » / « drizzle » comprises)
  if (
    str.includes('pluie fine') ||
    str.includes('pluie légère') ||
    str.includes('bruine') ||
    str.includes('drizzle') ||
    str.includes('light rain') ||
    str.includes('رذاذ') ||
    str.includes('مطر خفيف')
  ) {
    return lang === 'ar' ? 'مطر خفيف' : lang === 'en' ? 'Light rain' : 'Pluie fine';
  }

  if (lang === 'ar') {
    if (str.includes('ensoleillé') || str.includes('soleil') || str.includes('sunny')) return 'مشمس';
    if (str.includes('dégagé') || str.includes('claire') || str.includes('clear')) return isDay ? 'سماء صافية' : 'ليل صافٍ';
    if (str.includes('éclaircies') || str.includes('peu nuageux')) return isDay ? 'صحو جزئي' : 'قليل الغيوم';
    if (str.includes('partiellement') || str.includes('partly')) return 'غائم جزئياً';
    if (str.includes('très nuageux') || str.includes('mostly cloudy')) return 'غائم بدرجة كبيرة';
    if (str.includes('couvert') || str.includes('overcast') || str.includes('nuageux')) return 'غائم كلياً';
    if (str.includes('brume sèche') || str.includes('dry haze')) return 'ضباب جاف';
    if (str.includes('brume de poussière') || str.includes('poussière') || str.includes('sable') || str.includes('dust')) return 'عوالق ترابية';
    if (str.includes('brouillard') || str.includes('fog')) return 'ضباب';
    if (str.includes('neige') || str.includes('snow')) return 'ثلوج';
    if (str.includes('averses') || str.includes('shower')) return 'زخات مطر';
    if (str.includes('forte pluie') || str.includes('heavy rain')) return 'أمطار غزيرة';
    if (str.includes('pluie') || str.includes('rain')) return 'أمطار';
    if (str.includes('orage') || str.includes('thunder')) return 'عواصف رعدية';
  }

  if (lang === 'en') {
    if (str.includes('ensoleillé')) return 'Sunny';
    if (str.includes('dégagé') || str.includes('claire')) return isDay ? 'Clear sky' : 'Clear night';
    if (str.includes('éclaircies') || str.includes('peu nuageux')) return isDay ? 'Partly sunny' : 'Few clouds';
    if (str.includes('partiellement nuageux')) return 'Partly cloudy';
    if (str.includes('très nuageux')) return 'Mostly cloudy';
    if (str.includes('couvert') || str.includes('nuageux')) return 'Overcast';
    if (str.includes('brume sèche')) return 'Dry haze';
    if (str.includes('brume de poussière') || str.includes('poussière') || str.includes('sable')) return 'Dust haze';
    if (str.includes('brouillard')) return 'Fog';
    if (str.includes('neige')) return 'Snow';
    if (str.includes('averses')) return 'Showers';
    if (str.includes('forte pluie')) return 'Heavy rain';
    if (str.includes('pluie')) return 'Rain';
    if (str.includes('orage')) return 'Thunderstorm';
  }

  if (lang === 'fr') {
    if (str.includes('dry haze')) return 'Brume sèche';
    if (str.includes('dust')) return 'Brume de poussière';
    if (str.includes('fog')) return 'Brouillard';
    if (str.includes('snow')) return 'Neige';
    if (str.includes('showers') || str.includes('shower')) return 'Averses';
    if (str.includes('heavy rain')) return 'Forte pluie';
    if (str.includes('freezing rain')) return 'Pluie verglaçante';
    if (str.includes('thunderstorm') || str.includes('thunder')) return 'Orage';
    if (str.includes('sunny')) return 'Ensoleillé';
    if (str.includes('mostly cloudy')) return 'Très nuageux';
    if (str.includes('overcast')) return 'Couvert';
    if (str.includes('partly cloudy')) return 'Partiellement nuageux';
    if (str.includes('clear')) return isDay ? 'Ensoleillé' : 'Ciel dégagé';
  }

  return String(descOrCode);
}

/**
 * Localized Day Length String (e.g. 12h 05m -> ١٢ س ٠٥ د)
 */
export function formatDayLength(dayLength?: string | null, lang: SupportedLanguage = 'fr'): string {
  if (!dayLength) return '--:--';
  const match = dayLength.match(/(\d+)\s*[h:]\s*(\d+)/i);
  if (!match) return lang === 'ar' ? toArabicDigits(dayLength) : dayLength;

  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  const mPad = String(m).padStart(2, '0');

  if (lang === 'ar') {
    return `${toArabicDigits(h)} س ${toArabicDigits(mPad)} د`;
  }
  return `${h}h ${mPad}m`;
}

/**
 * Localized Relative Day (aujourd'hui, hier, demain)
 */
export function formatRelativeDay(sub?: string | null, lang: SupportedLanguage = 'fr'): string {
  if (!sub) return '';
  const s = sub.toLowerCase();
  if (lang === 'ar') {
    if (s.includes('aujourd') || s.includes('today')) return 'اليوم';
    if (s.includes('hier') || s.includes('yesterday')) return 'أمس';
    if (s.includes('demain') || s.includes('tomorrow')) return 'غداً';
  }
  if (lang === 'en') {
    if (s.includes('aujourd') || s.includes('today')) return 'today';
    if (s.includes('hier') || s.includes('yesterday')) return 'yesterday';
    if (s.includes('demain') || s.includes('tomorrow')) return 'tomorrow';
  }
  return sub;
}

/**
 * Localized Arc Label (Lev / Couch)
 */
export function formatArcLabel(label: string, lang: SupportedLanguage = 'fr'): string {
  if (lang === 'ar') {
    if (label === 'Lev') return 'شروق';
    if (label === 'Couch') return 'غروب';
  }
  if (lang === 'en') {
    if (label === 'Lev') return 'Rise';
    if (label === 'Couch') return 'Set';
  }
  return label;
}

/**
 * Localized Arc Status (Visible / Non visible)
 */
export function formatArcCenterStatus(isUp: boolean, lang: SupportedLanguage = 'fr'): string {
  if (lang === 'ar') return isUp ? 'مرئي' : 'غير مرئي';
  if (lang === 'en') return isUp ? 'Visible' : 'Hidden';
  return isUp ? 'Visible' : 'Non visible';
}

/**
 * Localized Moon Age (e.g. 13 j 7 h 58 m 59 s)
 */
export function formatMoonAgeString(ageStr?: string | null, lang: SupportedLanguage = 'fr'): string {
  if (!ageStr) return '';
  const match = ageStr.match(/(\d+)\s*j\s*(\d+)\s*h\s*(\d+)\s*m\s*(\d+)\s*s/i);
  if (!match) return lang === 'ar' ? toArabicDigits(ageStr) : ageStr;

  const [_, d, h, m, s] = match;
  if (lang === 'ar') {
    return `${toArabicDigits(d)} ي ${toArabicDigits(h)} س ${toArabicDigits(m)} د ${toArabicDigits(s)} ث`;
  }
  if (lang === 'en') {
    return `${d}d ${h}h ${m}m ${s}s`;
  }
  return `${d} j ${h} h ${m} m ${s} s`;
}

/**
 * Localized Weather Day Label (Auj., Ven., Sam., Dim., etc.)
 */
export function getWeatherDayLabel(dayLabel?: string | null, lang: SupportedLanguage = 'fr'): string {
  if (!dayLabel) return '';
  const d = dayLabel.trim().toLowerCase();
  if (lang === 'ar') {
    if (d.includes('auj') || d.includes('today')) return 'اليوم';
    if (d.includes('dim') || d.includes('sun')) return 'الأحد';
    if (d.includes('lun') || d.includes('mon')) return 'الإثنين';
    if (d.includes('mar') || d.includes('tue')) return 'الثلاثاء';
    if (d.includes('mer') || d.includes('wed')) return 'الأربعاء';
    if (d.includes('jeu') || d.includes('thu')) return 'الخميس';
    if (d.includes('ven') || d.includes('fri')) return 'الجمعة';
    if (d.includes('sam') || d.includes('sat')) return 'السبت';
    return dayLabel;
  }
  if (lang === 'en') {
    if (d.includes('auj')) return 'Today';
    if (d.includes('dim')) return 'Sun';
    if (d.includes('lun')) return 'Mon';
    if (d.includes('mar')) return 'Tue';
    if (d.includes('mer')) return 'Wed';
    if (d.includes('jeu')) return 'Thu';
    if (d.includes('ven')) return 'Fri';
    if (d.includes('sam')) return 'Sat';
    return dayLabel;
  }
  return dayLabel;
}

/**
 * Localized Wind Direction Label (N, NE, ESE, etc.)
 */
export function getWindDirectionLabel(
  deg: number | null | undefined,
  format: 'short' | 'long' = 'short',
  lang: SupportedLanguage = 'fr'
): string {
  if (deg == null || isNaN(deg)) return '—';
  const normalized = ((Math.round(deg) % 360) + 360) % 360;
  const index = Math.round(normalized / 22.5) % 16;

  if (lang === 'ar') {
    const AR_DIRS = [
      { short: 'شمال', long: 'شمال' },
      { short: 'ش.ش.ق', long: 'شمال شمال شرقي' },
      { short: 'ش.ق', long: 'شمال شرقي' },
      { short: 'ق.ش.ق', long: 'شرق شمال شرقي' },
      { short: 'شرق', long: 'شرق' },
      { short: 'ق.ج.ق', long: 'شرق جنوب شرقي' },
      { short: 'ج.ق', long: 'جنوب شرقي' },
      { short: 'ج.ج.ق', long: 'جنوب جنوب شرقي' },
      { short: 'جنوب', long: 'جنوب' },
      { short: 'ج.ج.غ', long: 'جنوب جنوب غربي' },
      { short: 'ج.غ', long: 'جنوب غربي' },
      { short: 'غ.ج.غ', long: 'غرب جنوب غربي' },
      { short: 'غرب', long: 'غرب' },
      { short: 'غ.ش.غ', long: 'غرب شمال غربي' },
      { short: 'ش.غ', long: 'شمال غربي' },
      { short: 'ش.ش.غ', long: 'شمال شمال غربي' },
    ];
    return format === 'long' ? AR_DIRS[index].long : AR_DIRS[index].short;
  }

  if (lang === 'en') {
    const EN_DIRS = [
      { short: 'N', long: 'North' },
      { short: 'NNE', long: 'North-Northeast' },
      { short: 'NE', long: 'Northeast' },
      { short: 'ENE', long: 'East-Northeast' },
      { short: 'E', long: 'East' },
      { short: 'ESE', long: 'East-Southeast' },
      { short: 'SE', long: 'Southeast' },
      { short: 'SSE', long: 'South-Southeast' },
      { short: 'S', long: 'South' },
      { short: 'SSW', long: 'South-Southwest' },
      { short: 'SW', long: 'Southwest' },
      { short: 'WSW', long: 'West-Southwest' },
      { short: 'W', long: 'West' },
      { short: 'WNW', long: 'West-Northwest' },
      { short: 'NW', long: 'Northwest' },
      { short: 'NNW', long: 'North-Northwest' },
    ];
    return format === 'long' ? EN_DIRS[index].long : EN_DIRS[index].short;
  }

  const FR_DIRS = [
    { short: 'N', long: 'Nord' },
    { short: 'NNE', long: 'Nord-Nord-Est' },
    { short: 'NE', long: 'Nord-Est' },
    { short: 'ENE', long: 'Est-Nord-Est' },
    { short: 'E', long: 'Est' },
    { short: 'ESE', long: 'Est-Sud-Est' },
    { short: 'SE', long: 'Sud-Est' },
    { short: 'SSE', long: 'Sud-Sud-Est' },
    { short: 'S', long: 'Sud' },
    { short: 'SSO', long: 'Sud-Sud-Ouest' },
    { short: 'SO', long: 'Sud-Ouest' },
    { short: 'OSO', long: 'Ouest-Sud-Ouest' },
    { short: 'O', long: 'Ouest' },
    { short: 'ONO', long: 'Ouest-Nord-Ouest' },
    { short: 'NO', long: 'Nord-Ouest' },
    { short: 'NNO', long: 'Nord-Nord-Ouest' },
  ];
  return format === 'long' ? FR_DIRS[index].long : FR_DIRS[index].short;
}

/**
 * Localized Astronomical Peak Date (e.g. Sam. 26 sept. à 16:49 -> السبت ٢٦ سبتمبر الساعة ١٦:٤٩)
 */
export function formatAstronomicalPeak(
  dateIso?: string | null,
  lang: SupportedLanguage = 'fr',
  utcOffsetMinutes?: number
): string {
  if (!dateIso) return '';
  try {
    const rawDate = new Date(dateIso);
    if (isNaN(rawDate.getTime())) return '';
    const offsetMin = typeof utcOffsetMinutes === 'number' ? utcOffsetMinutes : -rawDate.getTimezoneOffset();
    const d = new Date(rawDate.getTime() + offsetMin * 60000);
    const dayOfWeek = d.getUTCDay();
    const dateNum = d.getUTCDate();
    const monthIdx = d.getUTCMonth();
    const hours = d.getUTCHours();
    const minutes = d.getUTCMinutes();

    if (lang === 'ar') {
      const dayNames = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
      const monthNames = [
        'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
        'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
      ];
      const day = dayNames[dayOfWeek];
      const dayNum = toArabicDigits(dateNum);
      const month = monthNames[monthIdx];
      const hh = toArabicDigits(String(hours).padStart(2, '0'));
      const mm = toArabicDigits(String(minutes).padStart(2, '0'));
      return `${day} ${dayNum} ${month} الساعة ${hh}:${mm}`;
    }
    if (lang === 'en') {
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const day = dayNames[dayOfWeek];
      const dayNum = dateNum;
      const month = monthNames[monthIdx];
      const hh = String(hours).padStart(2, '0');
      const mm = String(minutes).padStart(2, '0');
      return `${day}, ${month} ${dayNum} at ${hh}:${mm}`;
    }
    const dayNames = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
    const monthNames = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    const day = dayNames[dayOfWeek];
    const dayNum = dateNum;
    const month = monthNames[monthIdx];
    const hh = String(hours).padStart(2, '0');
    const mm = String(minutes).padStart(2, '0');
    return `${day} ${dayNum} ${month} à ${hh}:${mm}`;
  } catch {
    return '';
  }
}

/**
 * Localized short target date (e.g. Sam. 3 oct. / Sat, Oct 3 / السبت ٣ أكتوبر).
 * - Date seule ("2026-10-03") : lue telle quelle (aucun décalage de fuseau).
 * - Instant ISO ("...T...Z") : converti dans le fuseau du LIEU via `utcOffsetMinutes`
 *   (à défaut, fuseau de l'appareil).
 */
export function formatTargetShortDate(
  dateIso?: string | null,
  lang: SupportedLanguage = 'fr',
  utcOffsetMinutes?: number
): string {
  if (!dateIso) return '';
  try {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateIso);
    let dayOfWeek: number;
    let dateNum: number;
    let monthIdx: number;

    if (match && !dateIso.includes('T')) {
      const year = +match[1];
      monthIdx = +match[2] - 1;
      dateNum = +match[3];
      dayOfWeek = new Date(Date.UTC(year, monthIdx, dateNum, 12, 0, 0)).getUTCDay();
    } else {
      const rawDate = new Date(dateIso);
      if (isNaN(rawDate.getTime())) return '';
      const offsetMin = typeof utcOffsetMinutes === 'number' ? utcOffsetMinutes : -rawDate.getTimezoneOffset();
      const d = new Date(rawDate.getTime() + offsetMin * 60000);
      dayOfWeek = d.getUTCDay();
      dateNum = d.getUTCDate();
      monthIdx = d.getUTCMonth();
    }

    if (lang === 'ar') {
      const dayNames = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
      const monthNames = [
        'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
        'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
      ];
      return `${dayNames[dayOfWeek]} ${toArabicDigits(dateNum)} ${monthNames[monthIdx]}`;
    }
    if (lang === 'en') {
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${dayNames[dayOfWeek]}, ${monthNames[monthIdx]} ${dateNum}`;
    }
    const dayNames = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
    const monthNames = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    return `${dayNames[dayOfWeek]} ${dateNum} ${monthNames[monthIdx]}`;
  } catch {
    return '';
  }
}
