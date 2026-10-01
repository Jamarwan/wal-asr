import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

// Couleur du sable le plus clair du SVG de la bannière (dunes du fond)
export const SAND_BASE = '#EEBE8B';
// Même couleur en rgb, pour les fondus rgba(...)
export const SAND_BASE_RGB = '238, 190, 139';

/**
 * Fond "sable" : aplat de couleur + grain répété (tuile transparente 256x256).
 * À placer en premier enfant d'un conteneur plein écran, uniquement en mode clair.
 *
 * Emplacement : src/components/SandBackground.tsx
 * Fichier requis : src/assets/sand_grain.png
 */
export function SandBackground() {
    return (
        <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: SAND_BASE }]}
        >
            <Image
                source={require('../assets/sand_grain.png')}
                resizeMode="repeat"
                style={styles.grain}
                fadeDuration={0}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    grain: {
        width: '100%',
        height: '100%',
    },
});