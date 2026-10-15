// Faux react-native pour l'audit.
const A: any = ((globalThis as any).__audit = (globalThis as any).__audit ?? {});

export const Platform = {
  get OS() { return A.os ?? 'android'; },
  select: (o: any) => o[A.os ?? 'android'] ?? o.default,
};
export const Alert = { alert: () => {} };
export const Linking = { openSettings: async () => {}, openURL: async () => {}, canOpenURL: async () => true };
export const AppState = { currentState: 'active', addEventListener: () => ({ remove() {} }) };
export const Dimensions = { get: () => ({ width: 412, height: 915, scale: 2.6, fontScale: 1 }) };
export const StyleSheet = { create: (s: any) => s, absoluteFillObject: {}, flatten: (s: any) => s };
export const DeviceEventEmitter = { addListener: () => ({ remove() {} }), emit() {} };
export class NativeEventEmitter { addListener() { return { remove() {} }; } removeAllListeners() {} }

// Module natif simulé : toute méthode existe et enregistre ses appels.
function nativeMethod(name: string) {
  return (...args: any[]) => {
    (A.nativeCalls ??= []).push([name, args]);
    if (name === 'setSchedule') {
      let list = args[0];
      if (typeof list === 'string') { try { list = JSON.parse(list); } catch { /* garde la chaîne */ } }
      A.nativeSchedule = list;
    }
    return Promise.resolve(true);
  };
}
export const NativeModules: any = new Proxy({}, {
  get: (_t, name: string) => {
    if (A.nativeAvailable === false) return undefined;
    // Le module lui-même est un Proxy : n'importe quelle méthode (setSchedule, play, …) est une fonction.
    return new Proxy({}, { get: (_x, method: string) => (method === '__name' ? name : nativeMethod(method)) });
  },
});
export default { Platform, Alert, Linking, AppState, Dimensions, StyleSheet, NativeModules, DeviceEventEmitter, NativeEventEmitter };
