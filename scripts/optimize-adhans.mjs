/**
 * Wal-Asr Audio Optimizer & Normalizer
 * 
 * Pipeline complet de conversion haute-fidélité pour les adhans de Wal-Asr :
 * - Sources vérifiées en vraie Haute Qualité (44 100 Hz / 48 000 Hz, 128-192 kbit/s)
 * - Conversion FFmpeg unifiée : Mono, 44 100 Hz, 48 kbit/s LAME MP3
 * - Normalisation sonore broadcast professionnelle EBU R128 (-16 LUFS, TP -1.5 dB, LRA 11)
 * - Déploiement automatique vers :
 *     1. android/app/src/main/res/raw/  (Service Android en arrière-plan)
 *     2. src/assets/audio/             (Player React Native & iOS)
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import https from 'https';
import http from 'http';

const ROOT_DIR = process.cwd();
const CACHE_DIR = path.join(ROOT_DIR, '.cache', 'audio_sources');
const DEST_RAW = path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'res', 'raw');
const DEST_ASSETS = path.join(ROOT_DIR, 'src', 'assets', 'audio');

// 22 fichiers audio à mettre à niveau en vraie Haute Fidélité
const AUDIO_SOURCES = [
  // 1. Grands Adhans Historiques & Villes Saintes
  {
    target: 'adhan_makkah.mp3',
    title: 'La Mecque (Cheikh Ali Ahmad Mulla - Al-Haram Al-Makki)',
    url: 'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Ali_Ibn_Ahmad_Mala_HQ.mp3',
  },
  {
    target: 'adhan_madina.mp3',
    title: 'Médine (Al-Masjid An-Nabawi)',
    url: 'https://archive.org/download/full-madinah.mp3/full-madinah.mp3.mp3',
  },
  {
    target: 'adhan_aqsa.mp3',
    title: 'Al-Quds (Mosquée Al-Aqsa / Dôme du Rocher)',
    url: 'https://archive.org/download/AzanMagribDomeOfRockFri11.4.14/Azan%20Magrib%20Dome%20of%20Rock%20Fri%2011.4.14.mp3',
  },
  {
    target: 'adhan_egypt.mp3',
    title: "Adhan d'Égypte (Le Caire - Makam traditionnel)",
    url: 'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Ahmad_Ali_2_-_Egypt_(%D8%A3%D8%AD%D9%85%D8%AF_%D8%B9%D9%84%D9%8A_-_%D9%85%D8%B5%D8%B1).mp3',
  },
  {
    target: 'adhan_abdul_hakam.mp3',
    title: 'Cheikh Muhammad Abdul Hakam',
    url: 'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Muhammad_Abd_Al_Hakem_(%D9%85%D8%AD%D9%85%D8%AF_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%AD%D9%83%D9%85).mp3',
  },
  {
    target: 'adhan_sharif_doman.mp3',
    title: 'Cheikh Sharif Doman (Fatih Camii)',
    url: 'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Anuar_Duman_-_Turkey_(%D8%A3%D9%86%D9%88%D8%A7%D8%B1_%D8%AF%D9%88%D9%85%D8%A7%D9%86_-_%D8%AA%D8%B1%D9%83%D9%8A%D8%A7).mp3',
  },
  {
    target: 'adhan_bakir_bash.mp3',
    title: 'Cheikh Bakir Bash (Hafiz Bekir Büyükbaş - Style Ottoman)',
    url: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
  },
  {
    target: 'adhan_hafiz_murad.mp3',
    title: 'Hafiz Murad (Adhan solennel)',
    url: 'https://cdn.aladhan.com/audio/adhans/a2.mp3',
  },
  {
    target: 'adhan_hafez.mp3',
    title: 'Cheikh Hafez (Mukhtar Abdul Hamid Hafez)',
    url: 'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Mukhtar_Abelhamed_Hafed_(%D9%85%D8%AE%D8%AA%D8%A7%D8%B1_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%AD%D9%85%D9%8A%D8%AF_%D8%AD%D8%A7%D9%81%D8%B8).mp3',
  },
  {
    target: 'adhan_al_hussaini.mp3',
    title: 'Cheikh Al-Hussaini (Hussain Afifi)',
    url: 'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Hussain_Afifi_(%D8%AD%D8%B3%D9%8A%D9%86_%D8%B9%D9%81%D9%8A%D9%81%D9%8A).mp3',
  },
  {
    target: 'adhan_abdul_ghaffar.mp3',
    title: 'Cheikh Abdul Ghaffar (Fares Abdul Ghani)',
    url: 'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Fares_Abdul_Ghane_(%D9%81%D8%A7%D8%B1%D8%B3_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%BA%D9%86%D9%8A).mp3',
  },
  {
    target: 'adhan_saber.mp3',
    title: 'Adhan Saber (Samer Al-Sagheer)',
    url: 'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Samer_Al_Sagher_(%D8%B3%D8%A7%D9%85%D8%B1_%D8%A7%D9%84%D8%B5%D8%BA%D9%8A%D8%B1).mp3',
  },
  {
    target: 'adhan_yusuf_islam.mp3',
    title: 'Yusuf Islam (The Call to Prayer)',
    url: 'https://archive.org/download/AthanByYusufIslam/AthanByYusufIslam.mp3',
  },
  {
    target: 'adhan_nasser_qatami.mp3',
    title: 'Cheikh Nasser Al-Qatami',
    url: 'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Nasser_Al_Qatami_1_-_Saudi_Arabia_(%D9%86%D8%A7%D8%B5%D8%B1_%D8%A7%D9%84%D9%82%D8%B7%D8%A7%D9%85%D9%8A_-_%D8%A7%D9%84%D9%85%D9%85%D9%84%D9%83%D8%A9_%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9_%D8%A7%D9%84%D8%B3%D8%B9%D9%88%D8%AF%D9%8A%D8%A9).mp3',
  },
  {
    target: 'adhan_takbeer_ali_mulla.mp3',
    title: "Takbeerat Al-Eid (Cheikh Ali Ahmad Mulla d'Al-Haram)",
    url: 'https://archive.org/download/Takbeer_Al-Eid_Makkah/Ali_Mulla.mp3',
  },

  // 2. Adhans Fajr Spécialisés
  {
    target: 'adhan_fajr_makkah.mp3',
    title: 'Fajr La Mecque (Al-Haram Al-Makki)',
    url: 'https://archive.org/download/adhan_202303/alfajr-alharam-almakiya.mp3',
  },
  {
    target: 'adhan_fajr_madina.mp3',
    title: 'Fajr Médine (Cheikh Sunbul)',
    url: 'https://archive.org/download/31813MadinahFajrAdhanSheikhSunbul/31-8-13%20Madinah%20Fajr%20Adhan%20Sheikh%20Sunbul.mp3',
  },
  {
    target: 'adhan_fajr_algerie.mp3',
    title: "Fajr Algérie (Riad d'Algérie)",
    url: 'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Riad_Al_Djazairi_-_Algeria_(%D8%B1%D9%8A%D8%A7%D8%B6_%D8%A7%D9%84%D8%AC%D8%B2%D8%A7%D8%A6%D8%B1%D9%8A_-_%D8%A7%D9%84%D8%AC%D8%B2%D8%A7%D8%A6%D8%B1).mp3',
  },
  {
    target: 'adhan_fajr_egypt.mp3',
    title: 'Fajr Égypte (Cheikh Nasreddine Toubar)',
    url: 'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Fajr_Adhan_by_Nasreddine_Toubar_(%D8%A7%D8%B0%D8%A7%D9%86_%D8%A7%D9%84%D9%81%D8%AC%D8%B1_%D8%A8%D8%B5%D9%88%D8%AA_%D9%86%D8%B5%D8%B1_%D8%A7%D9%84%D8%AF%D9%8A%D9%86_%D8%B7%D9%88%D8%A8%D8%A7%D8%B1).mp3',
  },
  {
    target: 'adhan_fajr_kuwait_0.mp3',
    title: 'Fajr Koweït (1) (Cheikh Mishary Rashid Alafasy)',
    url: 'https://cdn.aladhan.com/audio/adhans/a4.mp3',
  },
  {
    target: 'adhan_fajr_kuwait_1.mp3',
    title: 'Fajr Koweït (2) (Cheikh Mishary Rashid Alafasy)',
    url: 'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Mishary_Rashid_Alafasy_4_-_Fajr_Kuwait_(%D9%85%D8%B4%D8%A7%D8%B1%D9%8A_%D8%B1%D8%A7%D8%B4%D8%AF_%D8%A7%D9%84%D8%B9%D9%81%D8%A7%D8%B3%D9%8A_-_%D9%81%D8%AC%D8%B1_%D8%A7%D9%84%D9%83%D9%88%D9%8A%D8%AA).mp3',
  },
  {
    target: 'adhan_fajr_umm_al_quwain.mp3',
    title: 'Fajr Golfe / Umm Al-Quwain (Cheikh Ali Hassan Abd Al-Khaliq)',
    url: 'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Ali_Hassan_Abd_Al_Khaliq_-_Qatar_(%D8%B9%D9%84%D9%8A_%D8%AD%D8%B3%D9%86_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%AE%D8%A7%D9%84%D9%82_-_%D9%82%D8%B7%D8%B1).mp3',
  },
];

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    if (fs.existsSync(dest) && fs.statSync(dest).size > 20000) {
      return resolve(dest);
    }
    const client = url.startsWith('https') ? https : http;
    client.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } }, (response) => {
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        return downloadFile(response.headers.location, dest).then(resolve).catch(reject);
      }
      if (response.statusCode !== 200) {
        return reject(new Error(`HTTP ${response.statusCode} for ${url}`));
      }
      const file = fs.createWriteStream(dest);
      response.pipe(file);
      file.on('finish', () => {
        file.close(() => resolve(dest));
      });
    }).on('error', (err) => {
      if (fs.existsSync(dest)) fs.unlinkSync(dest);
      reject(err);
    });
  });
}

async function main() {
  console.log('===========================================================');
  console.log('Wal-Asr Audio Optimizer : Encodage HQ & Normalisation EBU');
  console.log('===========================================================\n');

  for (const dir of [CACHE_DIR, DEST_RAW, DEST_ASSETS]) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }

  let successCount = 0;

  for (const item of AUDIO_SOURCES) {
    console.log(`Traitement : ${item.title}`);
    console.log(`  Fichier cible : ${item.target}`);
    const cacheFile = path.join(CACHE_DIR, item.target.replace('.mp3', '_raw.mp3'));
    const tempOptFile = path.join(CACHE_DIR, item.target);

    try {
      process.stdout.write(`  1. Téléchargement source HQ... `);
      await downloadFile(item.url, cacheFile);
      const rawSize = Math.round(fs.statSync(cacheFile).size / 1024);
      console.log(`OK (${rawSize} Ko)`);

      process.stdout.write(`  2. FFmpeg (Mono, 44.1kHz, 48k LAME, EBU R128)... `);
      const cmd = `ffmpeg -y -i "${cacheFile}" -vn -ac 1 -ar 44100 -c:a libmp3lame -b:a 48k -af "loudnorm=I=-16:TP=-1.5:LRA=11" "${tempOptFile}"`;
      execSync(cmd, { stdio: 'pipe' });
      const optSize = Math.round(fs.statSync(tempOptFile).size / 1024);
      console.log(`OK (${optSize} Ko)`);

      process.stdout.write(`  3. Déploiement res/raw & src/assets/audio... `);
      fs.copyFileSync(tempOptFile, path.join(DEST_RAW, item.target));
      fs.copyFileSync(tempOptFile, path.join(DEST_ASSETS, item.target));
      console.log(`Terminé.\n`);
      successCount++;
    } catch (err) {
      console.error(`  ERREUR : ${err.message}\n`);
    }
  }

  console.log(`===========================================================`);
  console.log(`Bilan : ${successCount}/${AUDIO_SOURCES.length} adhans optimisés avec succès.`);
  console.log(`===========================================================`);
}

main().catch(console.error);
