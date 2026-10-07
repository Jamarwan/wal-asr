// Faux AsyncStorage pour l'audit.
const A: any = ((globalThis as any).__audit = (globalThis as any).__audit ?? {});
const m = () => A.storage as Map<string, string>;
const AsyncStorage = {
  getItem: async (k: string) => (m().has(k) ? (m().get(k) as string) : null),
  setItem: async (k: string, v: string) => { m().set(k, v); },
  removeItem: async (k: string) => { m().delete(k); },
  clear: async () => { m().clear(); },
  getAllKeys: async () => [...m().keys()],
  multiGet: async (ks: string[]) => ks.map((k) => [k, m().get(k) ?? null]),
};
export default AsyncStorage;
