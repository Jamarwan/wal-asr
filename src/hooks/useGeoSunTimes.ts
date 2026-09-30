import { useEffect, useState } from "react";
import * as Location from "expo-location";
import { getPrayerTimesForLocation } from "./src/lib/prayerService";
import { getSunTimes } from "./src/lib/sunTimes";

export function useGeoSunTimes() {
    const [sunTimes, setSunTimes] = useState<{ sunrise: Date | null; sunset: Date | null }>({
        sunrise: null,
        sunset: null,
    });

    useEffect(() => {
        (async () => {
            // Demande la permission
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== "granted") {
                console.warn("Permission localisation refusée");
                return;
            }

            // Récupère la position
            const loc = await Location.getCurrentPositionAsync({});
            const today = new Date();

            // Calcule les horaires de prières
            const prayerTimes = getPrayerTimesForLocation(today, loc.coords.latitude, loc.coords.longitude);

            // Extrait lever/coucher du soleil
            const { sunrise, sunset } = getSunTimes(prayerTimes, today);

            setSunTimes({ sunrise, sunset });
        })();
    }, []);

    return sunTimes;
}
