# Technical Documentation — Prayer Times and Calendars

This document describes how Wal-Asr calculates prayer times and handles Gregorian and Hijri dates. It covers inputs, calculation conventions, time zones, displayed calendars, notifications, widgets, available checks, and known limitations.

> **Scope and caution** — Prayer times are calculated from a location, date, convention, and solar model. The local Hijri calendar is an astronomical estimate based on an Umm al-Qura-style criterion. Neither replaces the schedule of a religious authority or an officially published calendar for a specific location. Differences of one or more minutes may result from the chosen convention, altitude, atmospheric conditions, rounding, or a local decision.

---

## 1. Overall Architecture

Calculation and presentation are divided into layers:

```text
Settings / GPS position or city
    ├── latitude, longitude
    ├── IANA time zone and fallback offset
    ├── method, madhhab, high-latitude rules
    └── manual corrections in minutes
            │
            ▼
src/lib/prayerService.ts
    ├── adapts application settings
    ├── calls the embedded solar/prayer engine
    ├── determines the current state and next prayers
    ├── formats times in the location's time zone
    └── adds night markers and Qibla
            │
            ├── PrayerTimesList.tsx / PrayerHeroCard.tsx
            ├── notifications/prayerNotifications.ts
            └── widget/refreshPrayerWidgetsTask.ts

Location date and time zone
    ├── src/lib/timeZoneUtils.ts
    ├── CalendarCard.tsx / PrayerTimesList.tsx
    └── src/lib/hijri.ts
            │
            ├── Gregorian civil dates
            └── locally calculated Hijri date
                    └── optional online UAQ verification
```

### Main responsibilities

| File | Responsibility |
|---|---|
| [`src/lib/prayerService.ts`](../../src/lib/prayerService.ts) | Application entry point for prayer times, settings adaptation, prayer state, Friday/Jumu'ah, formatting, and summary. |
| [`src/lib/adhan/PrayerTimes.ts`](../../src/lib/adhan/PrayerTimes.ts) | Fajr, sunrise, Dhuhr, Asr, sunset, Maghrib, and Isha calculations; corrections and rounding. |
| [`src/lib/adhan/SolarTime.ts`](../../src/lib/adhan/SolarTime.ts) | Solar transit, sunrise/sunset, and hour angles from solar coordinates. |
| [`src/lib/adhan/Astronomical.ts`](../../src/lib/adhan/Astronomical.ts) and [`src/lib/adhan/SolarCoordinates.ts`](../../src/lib/adhan/SolarCoordinates.ts) | Solar formulas, sidereal time, declination, right ascension, and time interpolation. |
| [`src/lib/adhan/CalculationMethod.ts`](../../src/lib/adhan/CalculationMethod.ts) | Parameters for the embedded calculation methods. |
| [`src/lib/adhan/PolarCircleResolution.ts`](../../src/lib/adhan/PolarCircleResolution.ts) | Resolution for days when required solar events do not occur. |
| [`src/lib/adhan/SunnahTimes.ts`](../../src/lib/adhan/SunnahTimes.ts) | The middle of the night and the last third of the night. |
| [`src/lib/timeZoneUtils.ts`](../../src/lib/timeZoneUtils.ts) | Conversion between instants and the location's civil dates/times, including IANA and DST support. |
| [`src/lib/hijri.ts`](../../src/lib/hijri.ts) | Adapts the Hijri date to the location's civil date; user adjustment, labels, and notable days. |
| [`src/lib/hijriUmmAlQura.ts`](../../src/lib/hijriUmmAlQura.ts) | Calendar anchors, local astronomical criterion, and Hijri-month traversal. |
| [`src/lib/hijriSyncService.ts`](../../src/lib/hijriSyncService.ts) | Optional verification through Aladhan mirrors in `UAQ` mode, offline cache, and API-provided holidays. |
| [`src/components/CalendarCard.tsx`](../../src/components/CalendarCard.tsx) | Calendar browsing and day, week, month, and year navigation. |
| [`src/components/PrayerTimesList.tsx`](../../src/components/PrayerTimesList.tsx) | Daily list and prayer-time tables for multiple days. |
| [`src/notifications/prayerNotifications.ts`](../../src/notifications/prayerNotifications.ts) | Builds and schedules prayer reminders and notifications. |
| [`src/widget/refreshPrayerWidgetsTask.ts`](../../src/widget/refreshPrayerWidgetsTask.ts) | Prepares and synchronizes widget data; refuses an update until the GPS time zone is confirmed. |
| [`android/app/src/main/java/com/walasr/app/widget/PrayerWidgetAvailability.kt`](../../android/app/src/main/java/com/walasr/app/widget/PrayerWidgetAvailability.kt) | Replaces cached native data with an explicit state when the location time zone is unavailable. |
| [`src/lib/settingsService.ts`](../../src/lib/settingsService.ts) | Types, default settings, available methods, and automatic regional profiles. |

---

## 2. Time Model and Location Time Zone

### 2.1. An instant and its displayed time are different things

Calculated times are `Date` objects—instants on the timeline. The `HH:MM` string is produced afterwards for display in the observed location's time zone. The phone's time zone is therefore not the intended source of truth when displaying a city in another zone.

The functions in [`src/lib/timeZoneUtils.ts`](../../src/lib/timeZoneUtils.ts) enforce this separation:

- `getLocationDateParts(date, timeZone, fallbackOffsetSeconds)` extracts the year, month, day, and civil time in the specified IANA time zone.
- `utcOffsetSecondsAt(timeZone, instant, fallbackOffsetSeconds)` gets the effective offset at that instant; it can vary with daylight-saving time.
- `getLocationCalendarDate(year, month, day, timeZone, fallbackOffsetSeconds)` converts a location's civil date into an instant anchored at local noon.
- `addLocationCalendarDays(...)` advances through the location's civil calendar; it does not assume every local day is exactly 24 hours.
- If the IANA zone is missing or invalid, functions can use the explicit offset supplied by the caller. A fixed fallback cannot, by itself, represent future DST changes.

Formatting in `prayerService.ts` determines the offset valid on each prayer date before producing wall-clock time. Without an IANA zone, it uses the supplied offset in minutes, or the device offset if none was supplied.

**GPS interface safeguard** — In GPS mode, a time zone is accepted only from a non-simulated weather response whose coordinates match the active position and whose IANA name is valid. Until confirmed, Home hides prayer times, the calendar, and local-time-dependent ephemerides; the Prayers tab shows an explicit state. The scheduler removes previous notifications and alarms and clears its persisted context so a background event cannot recreate a schedule for an old location or a fallback UTC offset. Native widgets do not retain their last displayable data: their persisted payload is replaced with a localized unavailable state, replacing their content and cancelling the persistent notification until a valid time zone is confirmed. The background refresh task follows the same rule. A zero-offset fallback is therefore never presented as a reliable GPS time. In City mode, the city's IANA time zone remains authoritative.

### 2.2. Civil date used for calculation

`getPrayerTimesForLocation(...)` receives a `Date` instant and anchors it to the location's civil day before creating the engine. Calendars and daily lists also construct days from the location's civil date components, then use `getLocationCalendarDate`.

The Gregorian calendar is the civil reference for identifying the date and weekday. UI month numbers run from 1 to 12; JavaScript `Date` APIs internally index months from 0 to 11. Gregorian leap years follow the usual civil rule: divisible by 4, except century years not divisible by 400.

> **Important prayer-engine limitation** — The local anchor produces a noon instant in the location's time zone, but `SolarTime` and `PrayerTimes` subsequently read year, month, and day using the system-local `Date` accessors (`getFullYear()`, `getMonth()`, `getDate()`) in the device's time zone. If local noon falls on a different civil day in the device zone—which can happen between far-apart zones, especially near the International Date Line—the components passed to the engine may refer to the adjacent day. The E10 test described below validates representative zones but does not cover this extreme case. Full support for every combination of device and target time zones must not be claimed until the engine receives explicit civil-date components or a date normalized independently of the system time zone.

### 2.3. Daylight-saving time and conversion limits

With a valid IANA zone, the offset is determined for the instant in question, not frozen at the phone's current value. This avoids applying a winter offset to a summer date, for example. Anchoring at noon also reduces exposure to DST transitions, which usually occur at night.

Civil times that fall within a skipped or repeated hour during an offset change require a resolution policy. `wallTimeToInstant` estimates the offset and performs a second resolution if the offset changed; tests must continue to cover this behaviour as the function evolves.

> **Coverage limit to keep visible** — The integration audit exercises Paris during a clock change, Tokyo, and a date transition in New York. This is representative coverage, not proof of compliance for every IANA zone, historical transition, or situation near the International Date Line.

---

## 3. Prayer Times: Conventions and Parameters

### 3.1. Calculation inputs

The application API `getPrayerTimesForLocation(...)` receives:

1. latitude and longitude in degrees;
2. an instant associated with the day to calculate;
3. a calculation method;
4. the selected madhhab for the Asr angle;
5. manual event corrections in minutes;
6. a high-latitude rule;
7. a polar-circle resolution policy;
8. the location's fallback UTC offset;
9. language and Jumu'ah-label options;
10. an optional IANA time-zone identifier.

Coordinates are stored as `Coordinates(latitude, longitude)`; the prayer solar core does not receive observer altitude. Local altitude, topographic horizon, surrounding terrain, buildings, and weather are therefore not direct inputs to this calculation.

### 3.2. Embedded methods

Fajr and Isha angles indicate solar depression below the horizon. An Isha interval in minutes replaces the Isha angle. The adjustments below are the `methodAdjustments` embedded in the code and are added to the user's manual corrections.

| Method (`CalculationMethodKey`) | Fajr | Isha | Other embedded parameters |
|---|---:|---:|---|
| `MuslimWorldLeague` | 18° | 17° | Dhuhr +1 min |
| `Egyptian` | 19.5° | 17.5° | Dhuhr +1 min |
| `Karachi` | 18° | 18° | Dhuhr +1 min |
| `UmmAlQura` | 18.5° | 90 min after sunset | Isha is an interval, not an angle |
| `Dubai` | 18.2° | 18.2° | Sunrise −3 min; Dhuhr, Asr, and Maghrib +3 min |
| `MoonsightingCommittee` | 18° | 18° | Dhuhr +5 min; Maghrib +3 min; special seasonal adjustment described below |
| `NorthAmerica` | 15° | 15° | Dhuhr +1 min |
| `Kuwait` | 18° | 17.5° | — |
| `Qatar` | 18° | 90 min after sunset | Isha is an interval |
| `Singapore` | 20° | 18° | Dhuhr +1 min; method rounding configured upward |
| `Tehran` | 17.7° | 14° | Maghrib at a solar angle of 4.5° when engine conditions are met |
| `Turkey` | 18° | 17° | Sunrise −7 min; Dhuhr +5 min; Asr +4 min; Maghrib +7 min |
| `Other` | 0° | 0° | No twilight angle defined; for a deliberately configured setup only |
| `Jafari` | 16° | 14° | — |
| `GulfRegion` | 19.5° | 90 min after sunset | Isha is an interval |
| `UOIF` | 12° | 12° | — |
| `Russia` | 16° | 15° | — |
| `JAKIM` | 20° | 18° | — |
| `Tunisia` | 18° | 18° | — |
| `Algeria` | 18° | 17° | — |
| `KEMENAG` | 20° | 18° | — |
| `Morocco` | 19° | 17° | — |
| `Lisbon` | 18° | 18° | — |
| `Jordan` | 18° | 18° | — |

These profiles are encoded calculation conventions. An organization or country name does not guarantee that the settings match its latest published circular. The descriptions in [`src/lib/settingsService.ts`](../../src/lib/settingsService.ts) and the parameters executed in [`src/lib/adhan/CalculationMethod.ts`](../../src/lib/adhan/CalculationMethod.ts) must be maintained together.

### 3.3. Automatic regional profile

`getAutomatedPrayerProfile(...)` in `settingsService.ts` suggests a profile based on country, country code, and latitude. The profile combines a method, madhhab, and high-latitude rule. It is a software preselection based on geographic groups, not detection of the authority followed by the user.

The automatic profile must not overwrite a manual choice without consent. Project defaults are MWL, Shafi'i madhhab, middle-of-the-night rule, and `AqrabBalad` resolution; the initial location mode is GPS.

### 3.4. Madhhab and Asr

The afternoon calculation uses the required shadow length after solar zenith:

```text
cot(h_Asr) = n + tan(|latitude − solar declination|)
```

- Shafi'i: `n = 1`.
- Hanafi: `n = 2`.

With identical parameters, the Hanafi condition requires a longer shadow and therefore gives a later Asr than factor 1. The settings interface exposes these as two choices; they are separate from the Fajr/Isha-angle method.

---

## 4. Prayer-Time Calculation Steps

### 4.1. Solar coordinates and transit

The embedded engine calculates solar coordinates for the day and adjacent days to correct/interpolate transit and hour-angle crossings. The formulas are in `SolarCoordinates.ts` and `Astronomical.ts` and are adapted from classical astronomical algorithms.

For geographic latitude `φ`, solar declination `δ`, and local hour angle `H`, geometric altitude `h` follows:

```text
sin(h) = sin(φ) sin(δ) + cos(φ) cos(δ) cos(H)
```

Transit is the Sun crossing the local meridian; it does not mean the Sun is at the zenith. Longitude shifts transit time, while latitude and declination control altitude and sunrise/sunset times. Transit correction includes changes in the Sun's position.

### 4.2. Sunrise and sunset

`SolarTime` searches for crossings of geometric altitude `−50/60°`, approximately `−0.8333°`. This conventional threshold combines average atmospheric refraction of about 34 arcminutes with the solar semidiameter of about 16 arcminutes.

This threshold is not a measurement of the actual horizon. Pressure, temperature, unusual refraction, observer altitude, topographic horizon, and local obstructions can shift the visible event.

### 4.3. Fajr and Isha

- **Fajr** is calculated from the Fajr-angle crossing before transit.
- **Isha** is calculated from the Isha-angle crossing after transit, unless the method defines a fixed delay after Maghrib.
- For profiles with Isha in minutes, the engine adds the interval to sunset.
- High-latitude rules provide a night-based limit when the expected angular crossing is absent or extreme.

The engine also applies an internal safety bound: if an angular Fajr/Isha result is missing or exceeds the calculated night limit, it selects the corresponding limit. `MoonsightingCommittee` uses a dedicated seasonal adjustment; the special one-seventh-of-night handling is enabled in the code only at northern latitudes greater than or equal to 55° (the test does not use the absolute latitude).

### 4.4. Dhuhr

Dhuhr starts from corrected solar transit, plus the method adjustment and manual correction. The engine then rounds Dhuhr up to the next minute (`Rounding.Up`) so the published time is not earlier than the calculated instant.

### 4.5. Maghrib

By default, Maghrib is based on sunset, followed by method and user adjustments. A method with `maghribAngle` can shift this marker; `PrayerTimes.ts` accepts the angular time only if it is after sunset and before Isha. Among current methods, Tehran is the profile that sets this angle.

### 4.6. Corrections and rounding

Manual `PrayerOffsets` corrections are in minutes and apply individually to Fajr, sunrise, Dhuhr, Asr, Maghrib, and Isha. For each prayer, the engine adds the user's correction to the method adjustment before final rounding.

- Nominal values are rounded according to the method policy, generally to the nearest minute.
- Dhuhr is always rounded upward.
- Corrections shift the calculated/displayed time; they do not change solar position or time zone.
- Sunrise has its own offset field because it is an astronomical and calendar marker, even though it is not an obligatory prayer.

---

## 5. High Latitudes and the Polar Circle

Fajr and Isha angles may not be crossed during some seasons. `highLatitudeRule` then defines the fraction of the night allocated to each side:

| Key | Engine rule | Fraction applied to Fajr and Isha |
|---|---|---:|
| `middleofthenight` | Middle of the Night | 1/2 of the night |
| `seventhofthenight` | Seventh of the Night | 1/7 of the night |
| `twilightangle` | Twilight Angle | corresponding angle divided by 60 |

`polarCircleResolution` applies when sunrise/sunset do not exist:

- **`AqrabBalad`**: starts 0.5° closer to the equator and can reduce the latitude in 0.5° steps while the search latitude remains within the 65° safety zone; longitude remains unchanged. If no valid event is found in that range, the engine returns to the original geometry, which may still be invalid. This is a geometric approximation, not a local lookup table.
- **`AqrabYaum`**: searches for a nearby day on which sunrise and sunset can be calculated, then reuses that day's geometry.
- **`Unresolved`**: does not substitute a nearby day or latitude; uncomputable results may remain invalid.

The high-latitude rule and polar-circle resolution are different mechanisms: the former mainly bounds Fajr/Isha using the night; the latter searches for computable sunrise/sunset geometry.

---

## 6. Prayer Semantics, Current State, and Night Markers

### 6.1. Five prayers and sunrise

The summary contains five obligatory prayers: Fajr, Dhuhr, Asr, Maghrib, and Isha. Sunrise, called Chourouq in the French interface, is a separate astronomical marker:

- `PrayerItem.isObligatory` is false for `sunrise`.
- `nextObligatory` skips sunrise and selects the next of the five prayers.
- The generic `nextPrayer` indicator may identify sunrise, since it is an ordered event between Fajr and Dhuhr.
- Sunrise notifications can be configured separately; their presence does not make sunrise an obligatory prayer.

The distinction between `nextPrayer` and `nextObligatory` is intentional and must be preserved in screens, widgets, and notifications.

### 6.2. Current prayer, next prayer, and Friday

The engine compares the current instant with calculated instants to determine the preceding and next events. After Isha, the service calculates the following day's Fajr and sets `nextIsTomorrow`. The preceding prayer before that day's Fajr is found from the previous night's Isha.

On Friday, the service can display Dhuhr under the localized name Jumu'ah (`jumuahOnFriday`, enabled by default). This does not create a sixth prayer or change Dhuhr's calculated time; it is a label and display-semantic choice.

The countdown uses the exact difference between instants. Below one minute, it is shown in seconds; above that, minutes are rounded up to avoid displaying “0 min” just before the event.

### 6.3. Middle of the night and last third

`SunnahTimes` calculates the night from that day's Maghrib to the next Fajr:

```text
night duration = Fajr(next day) − Maghrib(current day)
middle         = Maghrib + 1/2 × night duration
last third     = Maghrib + 2/3 × night duration
```

These are calculated night markers, not obligatory prayers. They are passed separately in `PrayerSummary`.

---

## 7. The App's Gregorian Calendar

### 7.1. Location's civil date

`CalendarCard` converts `initialDate` to the location's civil day and keeps a date anchored at local noon. Day, week, and month navigation advances through calendar components rather than blindly adding 86,400,000 ms to a local instant.

While the user is viewing the current day, the card follows changes to the location's civil date and time zone. Once a date is selected manually, updates to `initialDate` no longer replace that selection; the “today” action explicitly resumes automatic tracking.

The calendar provides:

- daily navigation and return to “today”;
- a seven-day strip around the selected date;
- ISO-8601 week number;
- week, month, and year views;
- Hijri events associated with each date;
- a date-specific prayer-time table in `PrayerTimesList`.

The weekly prayer-time view starts on Monday. Weekday is calculated from the location's Gregorian civil date; Friday may be labelled Jumu'ah in prayer schedules.

### 7.2. UI localization

Gregorian labels and weekdays in `CalendarCard` are defined in French, English, and Arabic. Arabic numerals can be converted through i18n helpers. Language changes text and writing direction; it does not change the selected civil day or prayer instants.

The Verse of the Day card receives the location's civil date as its reference date. `getVerseOfTheDay(...)` calculates the ordinal from calendar components without dividing a local duration by 24 hours, so a DST change cannot shift the selection by one day. The reference date refreshes when the location's day changes, while a widget that calls the service without an explicit date uses the device's civil day.

---

## 8. Hijri Calendar: Generation, Settings, and Verification

### 8.1. Local source: an astronomical engine inspired by Umm al-Qura

`formatHijriUmmAlQura(...)` first extracts the location's Gregorian date, applies `hijriAdjustment`, then normalizes the adjusted civil date to noon UTC. The main local calculation is `getAstronomicalHijriDate(...)` in `hijriUmmAlQura.ts`.

The engine:

1. selects a Muharram anchor year from `YEAR_ANCHORS`;
2. starts on the anchored first Hijri day;
3. successively evaluates each month's length as 29 or 30 days;
4. assigns the Hijri day, month, and year for the requested date;
5. caches the calculated month-start criterion in memory.

The coded anchors cover 1440 AH through 1455 AH, with these Gregorian dates:

| AH year | 1 Muharram (Gregorian anchor) | AH year | 1 Muharram (Gregorian anchor) |
|---:|---|---:|---|
| 1440 | 2018-09-11 | 1448 | 2026-06-16 |
| 1441 | 2019-08-31 | 1449 | 2027-06-06 |
| 1442 | 2020-08-20 | 1450 | 2028-05-25 |
| 1443 | 2021-08-09 | 1451 | 2029-05-14 |
| 1444 | 2022-07-30 | 1452 | 2030-05-04 |
| 1445 | 2023-07-19 | 1453 | 2031-04-23 |
| 1446 | 2024-07-07 | 1454 | 2032-04-11 |
| 1447 | 2025-06-26 | 1455 | 2033-03-31 |

These dates are starting anchors for the embedded calculation; they do not mean every future date is an entry in an official calendar shipped with the app.

### 8.2. Month-length criterion in the local calculation

`checkMeccaUmmAlQuraCriterion(...)` evaluates the estimated 29th day in Mecca against two conditions:

1. the nearest geocentric conjunction found by `Astronomy.SearchMoonPhase(0, ...)` occurs before sunset on the 29th day;
2. the calculated Moonset in Mecca occurs after sunset.

If both are true, the month is set to 29 days; otherwise it is set to 30. The observer uses the centralized Kaaba coordinates in `src/lib/compass/qiblaMath.ts`, including the altitude defined by the project.

> **Important** — This criterion and its anchors form a software approximation presented as an astronomical UAQ estimate. They are not a visual crescent sighting, a daily KACST publication, or an announcement of a month beginning by a religious authority. Religious use requiring a fixed calendar should follow the authority selected by the user.

### 8.3. Manual Hijri adjustment

`hijriAdjustment` shifts the Gregorian date by an integer number of days before calculating the Hijri day. The offered setting ranges from −2 to +2 days; `0` means no manual shift.

The same shift is passed to several surfaces: date pill, calendar, notifications, widgets, and lunar views. Components that display an online verification may apply a specific precedence described below. Keep the sign convention consistent: a positive number advances the Gregorian date used to obtain the Hijri day.

### 8.4. Optional Aladhan verification (`calendarMethod=UAQ`)

`fetchOnlineUmmAlQuraVerification(...)` queries up to three Aladhan hosts in sequence (`api.aladhan.com`, `api2.aladhan.com`, `api3.aladhan.com`) using the Gregorian-to-Hijri conversion path and `calendarMethod=UAQ`.

- Network timeout per mirror: 4.5 seconds.
- The local `AsyncStorage` cache is considered fresh for 6 hours.
- After a recent failure, retries are limited for 15 minutes.
- The response keeps the returned date, offset from the local engine, a status, and holidays supplied by the API.
- The next holiday is found by scanning the next 60 Gregorian days.
- If the network is unavailable, the service prefers the cache, then returns the local reference.

The date sent to the API is formed using local `Date` accessors (`getDate()`, `getMonth()`, `getFullYear()`), not components explicitly extracted in the location's time zone. A `Date` anchored at noon in a zone far from the system zone may therefore be sent as the adjacent day. In addition, the local comparison reference receives `targetDate` directly and normalizes its UTC components; near a date change between UTC and the target zone, the compared reference may also refer to a different day. The cache is a single entry, not a table indexed by target day: a fresh entry less than six hours old can be returned for another `targetDate`. The offset is exact in days when year and month match; if only the year matches but the month differs, code approximates it as +1 or −1; if the year differs, it leaves the offset at 0.

The Saudi verification card loads this result and, when the user has not selected a manual shift, may use `offsetFromAstro` for the displayed date. This does not turn other views into API-fed data: `formatHijriUmmAlQura` first uses the local engine, then its `Intl` fallback.

The service depends on an external API and a local cache; it is not a guaranteed real-time replica of an institutional database. In an API/source context, “official calendar” means the calendar returned by Aladhan's `UAQ` parameter, not proof of a decree or religious announcement.

### 8.5. Fallbacks and confidence range

In `formatHijriUmmAlQura(...)`, if the local engine throws an error, the code tries `Intl.DateTimeFormat` with the `islamic-umalqura` extension. This fallback receives the instant normalized to noon UTC and an optional `timeZone`; in far-eastern time zones, `Intl` may interpret the instant as the following local day. If this also fails, the function currently returns a hard-coded fallback date (`13 Rabia ath-Thani 1448 AH`). This value is not recalculated and must not be interpreted as the current date.

`getAstronomicalHijriDate(...)` contains anchors starting at 1440 AH and a traversal guard through 1460 AH. For dates before the first anchor, the current algorithm may clamp to day 1 of 1440 AH; beyond the guard, it returns 1 Muharram of the year after the traversal limit. These are not valid historical or future conversions and must not be treated as an officially certified range merely because the function accepts a `Date`.

---

## 9. Consumers and Cross-Screen Consistency

### 9.1. Screens

- `PrayerHeroCard` consumes the current summary, countdown, and next event.
- `PrayerTimesList` displays the day's events and calculates week/month/year views.
- `CalendarCard` pairs each selected Gregorian date with a calculated Hijri date.
- Concordance cards, the lunar view, and the Saudi card may display additional details or verification.

Time formatting must receive the location's IANA zone and fallback offset whenever available. Language is not a substitute for a time zone.

### 9.2. Notifications

`prayerNotifications.ts` schedules events from `getPrayerTimesForLocation(...)` results and notification settings. The scheduling calendar passes the time zone, fallback offset, and Hijri adjustment for labels. Sound options and notification categories do not alter astronomical instants.

Sunrise, middle of the night, and the last third have reminder semantics distinct from the five prayers. The absence of an adhan for such an event does not mean its time calculation failed.

### 9.3. Widgets

`refreshPrayerWidgetsTask.ts` calculates the prayer summary and Hijri date from the same persisted settings, then `syncPrayerWidget.ts` passes the content to widgets. Changes to summary format or time zone must therefore be propagated to both React Native components and native synchronization. If the required time zone is absent or invalid, interactive, settings, and background synchronization paths call the native module to immediately replace the payload with an unavailable marker. All widget providers then show a temporary localized card instead of cached data; publishing a valid payload automatically restores each usual layout.

---

## 10. Consistency Checks and Tests

The following checks are available in the repository and can be run from its root:

```powershell
npm run typecheck
npm run audit:astronomy
npx tsx --tsconfig scripts/audit/tsconfig.json scripts/audit/audit.ts --no-sources --tsc
```

The astronomy audit validates calculation items in its scope; it does not replace end-to-end testing of every screen and time zone. The integration audit includes:

- sunrise/sunset geometric consistency with the conventional solar threshold;
- Dhuhr consistency with meridian transit;
- ordering of Shafi'i/Hanafi Asr;
- absence of non-finite results in high-latitude cases;
- correspondence between profiles and generated times;
- local-day conversion across multiple time zones and DST;
- stable times when an IANA zone is provided despite a different fallback offset.

The `E10` check in `scripts/audit/audit.ts` uses Paris, Tokyo, and New York to exercise representative transitions/offsets. Add targeted cases before claiming exhaustive coverage, especially: longitude near ±180°, a device on the other side of the International Date Line, zones without DST, DST transitions at midnight, dates before the Hijri anchors, and dates beyond 1455/1460 AH.

For online comparison with AlAdhan prayer times, the audit provides `--online`; this comparison is optional and depends on the network, method, submitted parameters, and API assumptions. It is not a universal oracle.

---

## 11. Maintenance Invariants

When changing calculations or screens:

1. Keep civil date, time zone, and UTC instant explicitly distinct in signatures and comments.
2. Pass the location's time zone through to the display point; use the offset only as a fallback when the zone is unavailable.
3. Calculate weekday from the location's civil date, not inadvertently from the system time zone.
4. Apply date changes with a local calendar operation rather than a fixed 24-hour addition.
5. Preserve the distinction between `nextPrayer` and `nextObligatory`; sunrise is not a sixth prayer.
6. Do not mix twilight angles, madhhab, regional method, and offsets: they are different parameters.
7. Keep `CalculationMethod.ts` synchronized with descriptions/tables in `settingsService.ts`.
8. Show unavailability or provenance for fallbacks; do not present a fallback as confirmed official data.
9. Explicitly separate the local Hijri result, API verification, manual adjustment, and local religious decision.
10. Rerun audits after changes to calculations, dates, notifications, widgets, or settings.

---

## 12. Functional Limits That Must Remain Visible

- Prayer times depend on the selected method and corrections; two calendars can differ without either engine being broken.
- The −0.8333° threshold is conventional and does not model a measured local horizon.
- The embedded prayer engine does not directly use location altitude or weather measurements to correct refraction.
- A high-latitude resolution provides a substitution convention; it does not make solar events occur when the Sun does not rise or set.
- The local Hijri calendar follows anchors and a simplified astronomical criterion; month and holiday announcements remain the responsibility of the locally followed authorities.
- The Aladhan API and its cache are online-verification dependencies, not prerequisites for local calculation.
- Fallbacks must not be conflated: time-zone offset, Hijri `Intl` value, network cache, and fixed fallback date have different confidence levels.
- Documentation and labels should avoid “absolutely exact,” “observed,” or “official” for calculated results, conventions, or third-party API responses.

---

## 13. Glossary

| Term | Meaning in the app |
|---|---|
| **Instant** | An absolute point in time represented by a JavaScript `Date` object. |
| **Local civil date** | Year, month, day, and wall-clock time in the observed location's time zone. |
| **Transit / zawal** | The Sun's passage across the local meridian; the time basis for Dhuhr. |
| **Solar depression** | The angle of the Sun below the horizon, used notably for Fajr and Isha. |
| **Sunrise / Chourouq** | Sunrise; an astronomical marker distinct from obligatory prayers. |
| **Madhhab** | The shadow-length parameter that defines the Asr calculation in this implementation. |
| **High-latitude rule** | The fraction of the night used to bound difficult-to-obtain Fajr/Isha angles. |
| **Aqrab Balad / Aqrab Yaum** | Geometric substitution strategies when polar calculations have no valid solar event. |
| **Hijri anchor** | A coded Gregorian date used to start the first month of a Hijri year. |
| **Hijri adjustment** | An integer-day shift requested manually by the user. |
| **DST** | Seasonal civil-time offset change (summer/winter time), dependent on zone and date. |
