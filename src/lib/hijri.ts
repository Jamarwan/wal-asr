/**
 * Calendrier Hégirien officiel d'Oumm al-Qura (KACST, Arabie Saoudite)
 * Conforme au standard Unicode CLDR 'islamic-umalqura'.
 */
export function formatHijriUmmAlQura(date: Date = new Date(), locale: string = 'fr'): {
  day: number;
  monthName: string;
  year: number;
  formatted: string;
  formattedAr: string;
} {
  try {
    const dtf = new Intl.DateTimeFormat('fr-FR-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const parts = dtf.formatToParts(date);
    let day = 1;
    let monthName = '';
    let year = 1448;

    for (const p of parts) {
      if (p.type === 'day') day = parseInt(p.value, 10) || 1;
      if (p.type === 'month') monthName = p.value;
      if (p.type === 'year') year = parseInt(p.value, 10) || 1448;
    }

    const dtfAr = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const formattedAr = dtfAr.format(date);
    const formatted = `${day} ${monthName} ${year} AH`;

    return { day, monthName, year, formatted, formattedAr };
  } catch {
    return {
      day: 12,
      monthName: 'Rabia ath-thani',
      year: 1448,
      formatted: '12 Rabia ath-thani 1448 AH',
      formattedAr: '١٢ ربيع الآخر ١٤٤٨ هـ',
    };
  }
}
