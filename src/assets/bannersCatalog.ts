import { BANNER_BG1_SVG_LIGHT } from './bannerBg1Svg';
import { BANNER_BG2_SVG_LIGHT } from './bannerSvg';
import { BANNER_BG3_SVG_LIGHT } from './bannerBg3Svg';
import { BANNER_BG4_SVG_LIGHT } from './bannerBg4Svg';

export type HomeBannerKey = 'bg-1' | 'bg-2' | 'bg-3' | 'bg-4';

export interface HomeBannerItem {
  id: HomeBannerKey;
  titleFr: string;
  titleEn: string;
  titleAr: string;
  subtitleFr: string;
  subtitleEn: string;
  subtitleAr: string;
  xml: string;
}

export const HOME_BANNERS: HomeBannerItem[] = [
  {
    id: 'bg-1',
    titleFr: 'Dôme & Minaret',
    titleEn: 'Dome & Minaret',
    titleAr: 'القبة والمنارة',
    subtitleFr: 'Architecture sacrée & dunes célestes (Classique Wal-Asr)',
    subtitleEn: 'Sacred architecture & celestial dunes (Classic Wal-Asr)',
    subtitleAr: 'العمارة الإسلامية والكثبان السماوية (الأصالة)',
    xml: BANNER_BG1_SVG_LIGHT,
  },
  {
    id: 'bg-2',
    titleFr: 'Nuit Bédouine & Étoiles',
    titleEn: 'Bedouin Night & Stars',
    titleAr: 'ليالي البادية والنجوم',
    subtitleFr: 'Campement bédouin, collines et lueurs étoilées',
    subtitleEn: 'Bedouin tents, rolling hills and starlight',
    subtitleAr: 'خيام البادية والكثبان مع النجوم المتلألئة',
    xml: BANNER_BG2_SVG_LIGHT,
  },
  {
    id: 'bg-3',
    titleFr: 'Oasis & Dunes Dorées',
    titleEn: 'Oasis & Golden Dunes',
    titleAr: 'الواحة والكثبان الذهبية',
    subtitleFr: 'Palmeraie luxuriante, lagon d’eau pure et vagues de sable',
    subtitleEn: 'Lush palm grove, pristine lagoon and desert sand dunes',
    subtitleAr: 'واحة النخيل وبحيرة الماء العذب بين الكثبان',
    xml: BANNER_BG3_SVG_LIGHT,
  },
  {
    id: 'bg-4',
    titleFr: 'Désert des Caravanes',
    titleEn: 'Caravan Desert Dunes',
    titleAr: 'صحراء القوافل والنخيل',
    subtitleFr: 'Ondulations sahariennes, silhouettes de palmiers et horizon infini',
    subtitleEn: 'Sahara sand waves, palm silhouettes and endless horizon',
    subtitleAr: 'كثبان الصحراء المترامية وظلال النخيل الأصيلة',
    xml: BANNER_BG4_SVG_LIGHT,
  },
];

export function getHomeBannerItem(bannerId?: HomeBannerKey): HomeBannerItem {
  const found = HOME_BANNERS.find((b) => b.id === bannerId);
  return found ?? HOME_BANNERS[3]; // bg-4 par défaut
}

export function getHomeBannerXml(bannerId?: HomeBannerKey): string {
  return getHomeBannerItem(bannerId).xml;
}
