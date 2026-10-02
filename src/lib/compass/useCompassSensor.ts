import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { CompassService, CompassHeadingEvent } from './CompassModule';
import { normalizeHeadingDeg, calculateMagneticDeclination } from './qiblaMath';
import {
  combineSignal,
  shortestAngleDiff,
  stabilityScoreFromHeadings,
} from './sensorMath';

const SMOOTH = 0.18; // 18% exponential blend per reading for fluid needle motion
const HEADING_HISTORY = 12;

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

  const smoothedRef = useRef(0);
  const headingHistoryRef = useRef<number[]>([]);
  const gotSampleRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      CompassService.stopUpdates();
      return undefined;
    }

    gotSampleRef.current = false;
    setMode('checking');

    const handleHeading = (event: CompassHeadingEvent) => {
      gotSampleRef.current = true;
      const rawDeg = normalizeHeadingDeg(event.heading);

      // 1. Exponential low-pass filter
      const current = smoothedRef.current;
      const diff = shortestAngleDiff(current, rawDeg);
      const next = normalizeHeadingDeg(current + diff * SMOOTH);
      smoothedRef.current = next;
      setHeading(Math.round(next * 10) / 10);
      setMode('live');

      // 2. Rolling history for stability scoring
      const history = headingHistoryRef.current;
      history.push(rawDeg);
      if (history.length > HEADING_HISTORY) history.shift();
      const stab = stabilityScoreFromHeadings(history);
      setStability(stab);

      // 3. Field accuracy score
      let fieldScore = 90;
      if (event.accuracy < 0) {
        fieldScore = 20; // Needs calibration / magnetic distortion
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
  };
}
