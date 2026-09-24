import { Reciter } from './types';

export const RECITERS_CATALOG: Reciter[] = [
  {
    id: 'mishary',
    name: 'Mishary Rashid Alafasy',
    arabicName: 'مشاري بن راشد العفاسي',
    sub: 'Mélodieuse, claire et très expressive',
    folder: 'Alafasy_128kbps',
    riwayah: 'hafs',
  },
  {
    id: 'husary',
    name: 'Mahmoud Khalil Al-Husary',
    arabicName: 'محمود خليل الحصري',
    sub: 'Tajweed de référence mondiale',
    folder: 'Husary_128kbps',
    riwayah: 'hafs',
  },
  {
    id: 'abdul_basit',
    name: 'Abdul Basit Abdus Samad',
    arabicName: 'عبد الباسط عبد الصمد',
    sub: 'Murattal légendaire égyptien',
    folder: 'Abdul_Basit_Murattal_192kbps',
    riwayah: 'hafs',
  },
  {
    id: 'minshawi',
    name: 'Mohamed Siddiq El-Minshawi',
    arabicName: 'محمد صديق المنشاوي',
    sub: 'Élévation spirituelle et recueillement profond',
    folder: 'Minshawy_Murattal_128kbps',
    riwayah: 'hafs',
  },
  {
    id: 'ghamdi',
    name: 'Saad Al-Ghamdi',
    arabicName: 'سعد الغامدي',
    sub: 'Récitation fluide et apaisante',
    folder: 'Ghamadi_40kbps',
    riwayah: 'hafs',
  },
  {
    id: 'muaiqly',
    name: 'Maher Al-Muaiqly',
    arabicName: 'ماهر المعيقلي',
    sub: 'Imam de la Grande Mosquée de La Mecque',
    folder: 'Maher_AlMuaiqly_64kbps',
    riwayah: 'hafs',
  },
  {
    id: 'shatri',
    name: 'Abu Bakr Al-Shatri',
    arabicName: 'أبو بكر الشاطري',
    sub: 'Rythme posé et intonation touchante',
    folder: 'Abu_Bakr_Ash-Shaatree_128kbps',
    riwayah: 'hafs',
  },
  {
    id: 'shuraim',
    name: 'Saud Al-Shuraim',
    arabicName: 'سعود الشريم',
    sub: 'Ancien Imam de la Mosquée Sacrée',
    folder: 'Saood_ash-Shuraym_128kbps',
    riwayah: 'hafs',
  },
  {
    id: 'hudhaify',
    name: 'Ali Al-Hudhaify',
    arabicName: 'علي بن عبد الرحمن الحذيفي',
    sub: 'Grand Imam de la Mosquée du Prophète',
    folder: 'Hudaify_128kbps',
    riwayah: 'hafs',
  },
  {
    id: 'dosari_warsh',
    name: 'Ibrahim Al-Dosari (Warsh)',
    arabicName: 'إبراهيم الدوسري (ورش عن نافع)',
    sub: 'Récitation authentique selon la lecture de Warsh',
    folder: 'warsh/warsh_ibrahim_aldosary_128kbps',
    riwayah: 'warsh',
  },
];

export const DEFAULT_RECITER_ID = 'mishary';

export function getReciter(id?: string): Reciter {
  return (
    RECITERS_CATALOG.find((r) => r.id === id) ||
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
