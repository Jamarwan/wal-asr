const { withXcodeProject } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * Expo Config Plugin : withIosAudio
 * 
 * Copie automatiquement l'ensemble des fichiers audio (.mp3, .wav)
 * depuis 'src/assets/audio/' vers le bundle principal de l'application iOS (Xcode Resources),
 * permettant ainsi à iOS (Notifee & AVAudioPlayer) de jouer les sons d'Adhan pour les notifications.
 */
module.exports = function withIosAudio(config) {
  return withXcodeProject(config, (config) => {
    const xcodeProject = config.modResults;
    const projectRoot = config.modRequest.projectRoot;
    const audioDir = path.join(projectRoot, 'src', 'assets', 'audio');

    if (!fs.existsSync(audioDir)) {
      return config;
    }

    const audioFiles = fs.readdirSync(audioDir).filter(
      (f) => f.endsWith('.mp3') || f.endsWith('.wav') || f.endsWith('.caf') || f.endsWith('.aiff')
    );

    const projectName = config.modRequest.projectName || 'WalAsr';
    const targetDir = path.join(config.modRequest.platformProjectRoot, projectName);

    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const firstTargetUuid = xcodeProject.getFirstTarget().uuid;

    audioFiles.forEach((file) => {
      const srcFile = path.join(audioDir, file);
      const destFile = path.join(targetDir, file);

      try {
        fs.copyFileSync(srcFile, destFile);
        // Ajout du fichier à la phase de build "Resources" de la cible Xcode principale
        xcodeProject.addResourceFile(`${projectName}/${file}`, { target: firstTargetUuid });
      } catch (err) {
        console.warn(`[withIosAudio] Avertissement lors de la copie de ${file}:`, err.message);
      }
    });

    return config;
  });
};
