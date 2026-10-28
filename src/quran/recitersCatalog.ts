import { Reciter } from './types';

export const RECITERS_CATALOG: Reciter[] = [
  {
    id: 'mishary',
    name: 'Mishary Rashid Alafasy',
    arabicName: 'مشاري بن راشد العفاسي',
    sub: 'Mélodieuse, claire et très expressive',
    subAr: 'تلاوة عذبة وواضحة ومعبرة',
    folder: 'Alafasy_128kbps',
    riwayah: 'hafs',
  },
  {
    id: 'husary',
    name: 'Mahmoud Khalil Al-Husary',
    arabicName: 'محمود خليل الحصري',
    sub: 'Tajweed de référence mondiale',
    subAr: 'مرجع عالمي في إتقان أحكام التجويد',
    folder: 'Husary_128kbps',
    riwayah: 'hafs',
  },
  {
    id: 'abdul_basit',
    name: 'Abdul Basit Abdus Samad',
    arabicName: 'عبد الباسط عبد الصمد',
    sub: 'Murattal légendaire égyptien',
    subAr: 'تلاوة مرتلة مصرية متميزة',
    folder: 'Abdul_Basit_Murattal_192kbps',
    riwayah: 'hafs',
  },
  {
    id: 'minshawi',
    name: 'Mohamed Siddiq El-Minshawi',
    arabicName: 'محمد صديق المنشاوي',
    sub: 'Élévation spirituelle et recueillement profond',
    subAr: 'تلاوة روحانية تبعث على الخشوع',
    folder: 'Minshawy_Murattal_128kbps',
    riwayah: 'hafs',
  },
  {
    id: 'ghamdi',
    name: 'Saad Al-Ghamdi',
    arabicName: 'سعد الغامدي',
    sub: 'Récitation fluide et apaisante',
    subAr: 'تلاوة سلسة تبعث على السكينة',
    folder: 'Ghamadi_40kbps',
    riwayah: 'hafs',
  },
  {
    id: 'dossari',
    name: 'Yasser Al-Dossari',
    arabicName: 'ياسر الدوسري',
    sub: 'Imam de la Grande Mosquée de La Mecque',
    subAr: 'إمام المسجد الحرام بمكة المكرمة',
    folder: 'Yasser_Ad-Dussary_128kbps',
    riwayah: 'hafs',
  },
  {
    id: 'muaiqly',
    name: 'Maher Al-Muaiqly',
    arabicName: 'ماهر المعيقلي',
    sub: 'Imam de la Grande Mosquée de La Mecque',
    subAr: 'إمام المسجد الحرام بمكة المكرمة',
    folder: 'Maher_AlMuaiqly_64kbps',
    riwayah: 'hafs',
  },
  {
    id: 'jaber',
    name: 'Abdullah Ali Jaber',
    arabicName: 'عبد الله علي جابر',
    sub: 'Imam historique de la Mosquée Sacrée',
    subAr: 'إمام بارز من أئمة المسجد الحرام',
    folder: 'Ali_Jaber_64kbps',
    riwayah: 'hafs',
  },
  {
    id: 'shatri',
    name: 'Abu Bakr Al-Shatri',
    arabicName: 'أبو بكر الشاطري',
    sub: 'Rythme posé et intonation touchante',
    subAr: 'تلاوة هادئة وأداء مؤثر',
    folder: 'Abu_Bakr_Ash-Shaatree_128kbps',
    riwayah: 'hafs',
  },
  {
    id: 'shuraim',
    name: 'Saud Al-Shuraim',
    arabicName: 'سعود الشريم',
    sub: 'Ancien Imam de la Mosquée Sacrée',
    subAr: 'إمام سابق للمسجد الحرام',
    folder: 'Saood_ash-Shuraym_128kbps',
    riwayah: 'hafs',
  },
  {
    id: 'hudhaify',
    name: 'Ali Al-Hudhaify',
    arabicName: 'علي بن عبد الرحمن الحذيفي',
    sub: 'Grand Imam de la Mosquée du Prophète',
    subAr: 'إمام بارز للمسجد النبوي الشريف',
    folder: 'Hudhaify_128kbps',
    riwayah: 'hafs',
  },
  {
    id: 'dosari_warsh',
    name: 'Ibrahim Al-Dosari (Warsh)',
    arabicName: 'إبراهيم الدوسري (ورش عن نافع)',
    sub: 'Récitation authentique selon la lecture de Warsh',
    subAr: 'تلاوة برواية ورش عن نافع',
    folder: 'warsh/warsh_ibrahim_aldosary_128kbps',
    riwayah: 'warsh',
  },
];

export const DEFAULT_RECITER_ID = 'mishary';

export function normalizeReciterId(id?: string): string {
  if (!id) return DEFAULT_RECITER_ID;
  const trimmed = String(id).trim();
  // Legacy numeric IDs mapping
  if (trimmed === '7') return 'mishary';
  if (trimmed === '2') return 'abdul_basit';
  if (trimmed === '9') return 'husary';
  if (trimmed === '3') return 'shuraim';
  if (trimmed === '1') return 'ghamdi';
  if (trimmed === '5') return 'hudhaify';
  if (trimmed === '6') return 'minshawi';

  const found = RECITERS_CATALOG.find((r) => r.id === trimmed);
  if (found) return found.id;
  return DEFAULT_RECITER_ID;
}

export function getReciter(id?: string): Reciter {
  const normId = normalizeReciterId(id);
  return (
    RECITERS_CATALOG.find((r) => r.id === normId) ||
    RECITERS_CATALOG.find((r) => r.id === DEFAULT_RECITER_ID) ||
    RECITERS_CATALOG[0]
  );
}

function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

/**
 * Returns EveryAyah streaming URL for a specific verse
 */
export function getAyahAudioUrl(reciter: Reciter, surah: number, ayah: number): string {
  return `https://everyayah.com/data/${reciter.folder}/${pad3(surah)}${pad3(ayah)}.mp3`;
}
