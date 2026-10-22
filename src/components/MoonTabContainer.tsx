import React from 'react';
import { View } from 'react-native';
import { CalendarCard } from './CalendarCard';
import { YunusVerseCard } from './YunusVerseCard';
import { MoonDetailView } from './MoonDetailView';
import { AppSettings } from '../lib/settingsService';
import { EphemerisData } from '../lib/ephemeris';
import { PrayerSummary } from '../lib/prayerService';
import { CurrentWeather } from '../lib/weatherService';

interface MoonTabContainerProps {
  isActive: boolean;
  now: Date;
  settings: AppSettings;
  activeLat: number;
  activeLon: number;
  activeCityName: string;
  ephem: EphemerisData;
  prayer: PrayerSummary;
  weather: CurrentWeather;
  onOpenQuranToAyah?: (surah: number, ayah: number) => void;
  onPlayAyah?: (surah: number, ayah: number) => void;
}

export function MoonTabContainer({
  isActive,
  now,
  settings,
  activeLat,
  activeLon,
  activeCityName,
  ephem,
  prayer,
  weather,
  onOpenQuranToAyah,
  onPlayAyah,
}: MoonTabContainerProps) {
  return (
    <View>
      <CalendarCard
        key={now.toDateString()}
        initialDate={now}
        language={settings.language}
        onSelectDate={() => { }}
        style={{ marginTop: 0 }}
      />
      <YunusVerseCard
        language={settings.language}
        onOpenQuranToAyah={onOpenQuranToAyah}
        onPlayAyah={onPlayAyah}
      />
      <MoonDetailView
        lat={activeLat}
        lon={activeLon}
        cityName={activeCityName}
        ephem={ephem}
        prayer={prayer}
        language={settings.language}
        temperatureUnit={settings.temperatureUnit}
        hijriAdjustment={settings.hijriAdjustment}
        timezone={
          settings.locationMode === 'city'
            ? settings.selectedCity.timezone
            : settings.selectedCity?.timezone || undefined
        }
        utcOffsetSeconds={weather?.utcOffsetSeconds}
        isActive={isActive}
        onOpenQuranToAyah={onOpenQuranToAyah}
        onPlayAyah={onPlayAyah}
      />
    </View>
  );
}
