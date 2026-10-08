/**
 * Point d'entrée racine pour la génération des miniatures de widgets Wal-Asr.
 * Délègue au moteur bimodal officiel dans .agents/skills/generate-widget-previews/scripts/
 */
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const skillScript = path.join(__dirname, '..', '.agents', 'skills', 'generate-widget-previews', 'scripts', 'generate-widget-previews.mjs');
await import(`file://${skillScript.replace(/\\/g, '/')}`);
