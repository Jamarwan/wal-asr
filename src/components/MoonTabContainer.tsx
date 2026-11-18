import React from 'react';
import { View, ScrollView } from 'react-native';
import { CalendarCard } from './CalendarCard';
import { YunusVerseCard } from './YunusVerseCard';
import { MoonDetailView } from './MoonDetailView';
import { AppSettings } from '../lib/settingsService';
import { EphemerisData } from '../lib/ephemeris';
import { PrayerSummary } from '../lib/prayerService';
import { getLocationDateParts } from '../lib/timeZoneUtils';

interface MoonTabContainerProps {
  isActive: boolean;
  now: Date;
  settings: AppSettings;
  activeLat: number;
  activeLon: number;
  activeCityName: string;
  ephem: EphemerisData;
  prayer: PrayerSummary;
  timeZone?: string;
  utcOffsetSeconds: number;
  onOpenQuranToAyah?: (surah: number, ayah: number) => void;
  onPlayAyah?: (surah: number, ayah: number) => void;
  scrollRef?: React.RefObject<ScrollView | null>;
  focusPhasesRequest?: number;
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
  timeZone,
  utcOffsetSeconds,
  onOpenQuranToAyah,
  onPlayAyah,
  scrollRef,
  focusPhasesRequest,
}: MoonTabContainerProps) {
  const locationDate = getLocationDateParts(now, timeZone, utcOffsetSeconds);
  const locationDayKey = `${locationDate.year}-${locationDate.month}-${locationDate.day}`;
  return (
    <View>
      <CalendarCard
        key={locationDayKey}
        initialDate={now}
        language={settings.language}
        timeZone={timeZone}
        utcOffsetSeconds={utcOffsetSeconds}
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
        timezone={timeZone}
        utcOffsetSeconds={utcOffsetSeconds}
        isActive={isActive}
        scrollRef={scrollRef}
        focusPhasesRequest={focusPhasesRequest}
        onOpenQuranToAyah={onOpenQuranToAyah}
        onPlayAyah={onPlayAyah}
      />
    </View>
  );
}
