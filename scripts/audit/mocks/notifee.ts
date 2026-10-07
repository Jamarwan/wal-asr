// Faux Notifee pour l'audit : enregistre tout dans globalThis.__audit (aucun appel natif).
const A: any = ((globalThis as any).__audit = (globalThis as any).__audit ?? {});

export const AndroidCategory = { ALARM: 'alarm', REMINDER: 'reminder' };
export const AndroidImportance = { HIGH: 4, LOW: 2, DEFAULT: 3 };
export const AndroidVisibility = { PUBLIC: 1, PRIVATE: 0 };
export const AndroidStyle = { BIGTEXT: 1 };
export const AlarmType = {
  SET_AND_ALLOW_WHILE_IDLE: 'SET_AND_ALLOW_WHILE_IDLE',
  SET_ALARM_CLOCK: 'SET_ALARM_CLOCK',
  SET_EXACT_AND_ALLOW_WHILE_IDLE: 'SET_EXACT_AND_ALLOW_WHILE_IDLE',
};
export const AndroidNotificationSetting = { ENABLED: 1, DISABLED: 0, NOT_SUPPORTED: -1 };
export const AuthorizationStatus = { AUTHORIZED: 1, PROVISIONAL: 2, DENIED: 0, NOT_DETERMINED: -1 };
export const TriggerType = { TIMESTAMP: 0, INTERVAL: 1 };
export const EventType = { DISMISSED: 0, PRESS: 1, ACTION_PRESS: 2, DELIVERED: 3 };
export const TimestampTrigger = null;
export const Notification = null;
export const Event = null;

const settings = () => ({ authorizationStatus: 1, android: { alarm: A.alarm ?? 1 } });

const notifee = {
  createChannel: async (c: any) => { A.channels.set(c.id, c); return c.id; },
  deleteChannel: async (id: string) => { A.channels.delete(id); },
  setNotificationCategories: async () => {},
  requestPermission: async () => settings(),
  getNotificationSettings: async () => settings(),
  createTriggerNotification: async (n: any, t: any) => {
    A.created++;
    if (t.timestamp <= Date.now()) throw new Error('timestamp dans le passé : ' + n.id);
    A.triggers.set(n.id, { n, t });
    return n.id;
  },
  getTriggerNotificationIds: async () => [...A.triggers.keys()],
  cancelTriggerNotification: async (id: string) => { A.cancelled++; A.triggers.delete(id); },
  cancelNotification: async () => {},
  getDisplayedNotifications: async () => [],
  displayNotification: async (n: any) => { A.displayed.push(n); return n.id; },
  isBatteryOptimizationEnabled: async () => false,
  getPowerManagerInfo: async () => ({}),
  openNotificationSettings: async () => {},
  openAlarmPermissionSettings: async () => {},
  openBatteryOptimizationSettings: async () => {},
  openPowerManagerSettings: async () => {},
};
export default notifee;
