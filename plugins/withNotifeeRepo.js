const { withProjectBuildGradle } = require('@expo/config-plugins');

module.exports = function withNotifeeRepo(config) {
    return withProjectBuildGradle(config, (cfg) => {
        const marker = '@notifee/react-native/android/libs';
        if (!cfg.modResults.contents.includes(marker)) {
            const repo = `maven { url "$rootDir/../node_modules/${marker}" }`;
            cfg.modResults.contents = cfg.modResults.contents.replace(
                /allprojects\s*\{\s*repositories\s*\{/,
                (match) => `${match}\n    ${repo}`
            );
        }
        return cfg;
    });
};