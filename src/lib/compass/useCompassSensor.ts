import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { CompassService, CompassHeadingEvent } from './CompassModule';
import { normalizeHeadingDeg, calculateMagneticDeclination } from './qiblaMath';
import {
  combineSignal,
  smoothHeadingAdaptive,
  stabilityScoreFromHeadings,
} from './sensorMath';

const HEADING_HISTORY = 12;
const DIAGNOSTICS_INTERVAL_MS = 250; // Throttling des métriques de signal et stabilité (4 Hz)

export type CompassMode =
  | 'checking'
  | 'live'
  | 'unsupported'
  | 'permission_denied';

export type SignalQuality = 'unknown' | 'good' | 'weak' | 'very_weak';

export type CompassSensorReading = {
  heading: number;
  mode: CompassMode;
  signalStrength: number; // 0-100
  signalQuality: SignalQuality;
  stability: number;
  magneticDeclinationDeg: number;
  pitch: number;
  roll: number;
  isFlat: boolean;
  needsCalibration: boolean;
};

export function useCompassSensor(
  enabled: boolean,
  latitude: number,
  longitude: number
): CompassSensorReading {
  const [heading, setHeading] = useState(0);
  const [mode, setMode] = useState<CompassMode>('checking');
  const [signalStrength, setSignalStrength] = useState<number>(-1);
  const [signalQuality, setSignalQuality] = useState<SignalQuality>('unknown');
  const [stability, setStability] = useState(100);
  const [pitch, setPitch] = useState(0);
  const [roll, setRoll] = useState(0);
  const [isFlat, setIsFlat] = useState(true);
  const [needsCalibration, setNeedsCalibration] = useState(false);

  const smoothedRef = useRef(0);
  const lastEmittedHeadingRef = useRef<number | null>(null);
  const headingHistoryRef = useRef<number[]>([]);
  const gotSampleRef = useRef(false);
  const lastDiagnosticsTimeRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      CompassService.stopUpdates();
      return undefined;
    }

    gotSampleRef.current = false;
    lastEmittedHeadingRef.current = null;
    setMode('checking');

    const handleHeading = (event: CompassHeadingEvent) => {
      const isFirst = !gotSampleRef.current;
      gotSampleRef.current = true;
      const rawDeg = normalizeHeadingDeg(event.heading);

      // 1. Initialisation immédiate au premier échantillon pour éliminer le tournoiement depuis 0°
      if (isFirst) {
        smoothedRef.current = rawDeg;
        const rounded = Math.round(rawDeg * 10) / 10;
        lastEmittedHeadingRef.current = rounded;
        setHeading(rounded);
        setMode('live');
      } else {
        // 2. Filtre passe-bas adaptatif avec zone morte anti-jitter
        const next = smoothHeadingAdaptive(smoothedRef.current, rawDeg);
        smoothedRef.current = next;

        const rounded = Math.round(next * 10) / 10;
        if (rounded !== lastEmittedHeadingRef.current) {
          lastEmittedHeadingRef.current = rounded;
          setHeading(rounded);
        }
        setMode('live');
      }

      // 3. Échantillonnage pour historique de stabilité
      const history = headingHistoryRef.current;
      history.push(rawDeg);
      if (history.length > HEADING_HISTORY) history.shift();

      // 4. Diagnostics throttlés à 4 Hz (250 ms) pour soulager le cycle de rendu React
      const now = Date.now();
      if (now - lastDiagnosticsTimeRef.current >= DIAGNOSTICS_INTERVAL_MS || isFirst) {
        lastDiagnosticsTimeRef.current = now;

        const p = event.pitch ?? 0;
        const r = event.roll ?? 0;
        setPitch(Math.round(p));
        setRoll(Math.round(r));
        const flat = Math.abs(p) <= 30 && Math.abs(r) <= 30;
        setIsFlat(flat);

        const calibNeeded = event.accuracy < 0;
        setNeedsCalibration(calibNeeded);

        const stab = stabilityScoreFromHeadings(history);
        setStability(stab);

        let fieldScore = 90;
        if (calibNeeded) {
          fieldScore = 20; // Perturbation magnétique nécessitant calibration
        } else if (event.accuracy <= 5) {
          fieldScore = 100;
        } else if (event.accuracy <= 15) {
          fieldScore = 75;
        } else {
          fieldScore = 40;
        }

        const combined = combineSignal(fieldScore, stab);
        setSignalStrength(combined);

        if (combined >= 70) {
          setSignalQuality('good');
        } else if (combined >= 40) {
          setSignalQuality('weak');
        } else {
          setSignalQuality('very_weak');
        }
      }
    };

    const unsubscribe = CompassService.addListener(handleHeading);
    CompassService.startUpdates(latitude, longitude);

    // Timeout fallback if sensor takes too long
    const timer = setTimeout(() => {
      if (!gotSampleRef.current) {
        setMode('live'); // allow display anyway
      }
    }, 4000);

    // Handle AppState backgrounding to save power
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        CompassService.startUpdates(latitude, longitude);
      } else {
        CompassService.stopUpdates();
      }
    });

    return () => {
      clearTimeout(timer);
      unsubscribe();
      appStateSub.remove();
      CompassService.stopUpdates();
    };
  }, [enabled, latitude, longitude]);

  const magneticDeclinationDeg = calculateMagneticDeclination(latitude, longitude);

  return {
    heading,
    mode,
    signalStrength,
    signalQuality,
    stability,
    magneticDeclinationDeg,
    pitch,
    roll,
    isFlat,
    needsCalibration,
  };
}
