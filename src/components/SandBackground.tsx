import React from 'react';
import { StyleSheet, View } from 'react-native';

// Couleur du sable le plus clair du SVG de la bannière (dunes du fond)
export const SAND_BASE = '#EEBE8B';
// Même couleur en rgb, pour les fondus rgba(...)
export const SAND_BASE_RGB = '238, 190, 139';

/**
 * Fond "sable" uni (sans grain pour l'instant).
 * À placer en premier enfant d'un conteneur plein écran, uniquement en mode clair.
 */
export function SandBackground() {
    return (
        <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: SAND_BASE }]}
        />
    );
}