import React, { useEffect, useRef, useState } from "react";
import { Animated, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { SvgXml } from "react-native-svg";

type Props = {
    lightXml: string;            // SVG de jour
    darkXml: string;             // SVG de nuit
    sunrise?: Date | null;       // Chourouq du jour
    sunset?: Date | null;        // Maghrib du jour
    transitionMinutes?: number;  // durée de la transition autour du lever/coucher
    fadeMs?: number;             // durée du fondu visuel
    style?: StyleProp<ViewStyle>;
    // Contenu par-dessus la bannière. Peut être une fonction qui reçoit
    // isNight (true si on est plus près de la nuit que du jour).
    children?: React.ReactNode | ((isNight: boolean) => React.ReactNode);
};

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

// 0 = plein jour, 1 = pleine nuit
export function getNightAmount(
    now: Date,
    sunrise?: Date | null,
    sunset?: Date | null,
    transitionMinutes = 30
): number {
    // Repli si les horaires ne sont pas disponibles : 6h-18h
    if (!sunrise || !sunset) {
        const h = now.getHours() + now.getMinutes() / 60;
        return h >= 6 && h < 18 ? 0 : 1;
    }

    const t = now.getTime();
    const half = (transitionMinutes / 2) * 60_000;
    const rise = sunrise.getTime();
    const set = sunset.getTime();

    if (t < rise + half) {
        return clamp(1 - (t - (rise - half)) / (2 * half));
    }
    if (t >= set - half) {
        return clamp((t - (set - half)) / (2 * half));
    }
    return 0;
}

export function useNightAmount(
    sunrise?: Date | null,
    sunset?: Date | null,
    transitionMinutes = 30
) {
    const [amount, setAmount] = useState(() =>
        getNightAmount(new Date(), sunrise, sunset, transitionMinutes)
    );

    useEffect(() => {
        const update = () =>
            setAmount(getNightAmount(new Date(), sunrise, sunset, transitionMinutes));
        update();
        const id = setInterval(update, 60_000); // recalcul chaque minute
        return () => clearInterval(id);
    }, [sunrise?.getTime(), sunset?.getTime(), transitionMinutes]);

    return amount;
}

export default function DynamicBanner({
    lightXml,
    darkXml,
    sunrise,
    sunset,
    transitionMinutes = 30,
    fadeMs = 1500,
    style,
    children,
}: Props) {
    const night = useNightAmount(sunrise, sunset, transitionMinutes);
    const darkOpacity = useRef(new Animated.Value(night)).current;

    useEffect(() => {
        Animated.timing(darkOpacity, {
            toValue: night,
            duration: fadeMs,
            useNativeDriver: true,
        }).start();
    }, [night, fadeMs, darkOpacity]);

    const isNight = night >= 0.5;

    return (
        <View style={[styles.container, style]}>
            {/* Jour : toujours dessous, opaque */}
            <View style={StyleSheet.absoluteFill}>
                <SvgXml
                    xml={lightXml}
                    width="100%"
                    height="100%"
                    preserveAspectRatio="xMidYMid slice"
                />
            </View>

            {/* Nuit : par-dessus, opacité animée */}
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: darkOpacity }]}>
                <SvgXml
                    xml={darkXml}
                    width="100%"
                    height="100%"
                    preserveAspectRatio="xMidYMid slice"
                />
            </Animated.View>

            {typeof children === "function" ? children(isNight) : children}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: "100%",
        overflow: "hidden",
        borderRadius: 24,
    },
});