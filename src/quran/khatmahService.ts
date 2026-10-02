import AsyncStorage from '@react-native-async-storage/async-storage';

export interface KhatmahPlan {
  id: string;
  name: string;
  targetDays: number;
  startDate: string; // ISO date
  targetDate: string; // ISO date
  startPage: number;
  currentPage: number;
  lastUpdatedDate: string;
  todayStartPage: number;
  todayPagesRead: number;
  isCompleted: boolean;
}

const KHATMAH_STORAGE_KEY = '@walasr_khatmah_active_plan';
const TOTAL_MUSHAF_PAGES = 604;

export interface KhatmahStats {
  plan: KhatmahPlan | null;
  totalPages: number;
  currentPage: number;
  pagesRemaining: number;
  progressPercent: number;
  daysRemaining: number;
  dailyQuota: number;
  todayPagesRead: number;
  todayRemainingQuota: number;
  isCompleted: boolean;
}

/**
 * Creates or resets a Khatmah plan
 */
export async function createKhatmahPlan(
  targetDays: number = 30,
  startPage: number = 1,
  name: string = 'Khatmah Wal-Asr'
): Promise<KhatmahPlan> {
  const now = new Date();
  const target = new Date(now.getTime() + targetDays * 24 * 60 * 60 * 1000);

  const plan: KhatmahPlan = {
    id: `khatmah_${Date.now()}`,
    name,
    targetDays,
    startDate: now.toISOString(),
    targetDate: target.toISOString(),
    startPage: Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, startPage)),
    currentPage: Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, startPage)),
    lastUpdatedDate: now.toISOString().slice(0, 10),
    todayStartPage: Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, startPage)),
    todayPagesRead: 0,
    isCompleted: false,
  };

  await AsyncStorage.setItem(KHATMAH_STORAGE_KEY, JSON.stringify(plan));
  return plan;
}

/**
 * Retrieves the active Khatmah plan, updating daily counters if a new day began
 */
export async function getActiveKhatmahPlan(): Promise<KhatmahPlan | null> {
  try {
    const raw = await AsyncStorage.getItem(KHATMAH_STORAGE_KEY);
    if (!raw) return null;

    const plan: KhatmahPlan = JSON.parse(raw);
    const todayStr = new Date().toISOString().slice(0, 10);

    // If day changed, reset today's counters
    if (plan.lastUpdatedDate !== todayStr) {
      plan.lastUpdatedDate = todayStr;
      plan.todayStartPage = plan.currentPage;
      plan.todayPagesRead = 0;
      await AsyncStorage.setItem(KHATMAH_STORAGE_KEY, JSON.stringify(plan));
    }

    return plan;
  } catch {
    return null;
  }
}

/**
 * Updates current page in the active Khatmah plan
 */
export async function updateKhatmahProgress(page: number): Promise<KhatmahPlan | null> {
  try {
    const plan = await getActiveKhatmahPlan();
    if (!plan) return null;

    const clampedPage = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, page));
    if (clampedPage > plan.currentPage) {
      const delta = clampedPage - plan.currentPage;
      plan.todayPagesRead += delta;
      plan.currentPage = clampedPage;
    } else {
      plan.currentPage = clampedPage;
    }

    if (plan.currentPage >= TOTAL_MUSHAF_PAGES) {
      plan.isCompleted = true;
    }

    await AsyncStorage.setItem(KHATMAH_STORAGE_KEY, JSON.stringify(plan));
    return plan;
  } catch {
    return null;
  }
}

/**
 * Computes live statistics for the Khatmah
 */
export function computeKhatmahStats(plan: KhatmahPlan | null): KhatmahStats {
  if (!plan) {
    return {
      plan: null,
      totalPages: TOTAL_MUSHAF_PAGES,
      currentPage: 1,
      pagesRemaining: TOTAL_MUSHAF_PAGES,
      progressPercent: 0,
      daysRemaining: 30,
      dailyQuota: Math.ceil(TOTAL_MUSHAF_PAGES / 30),
      todayPagesRead: 0,
      todayRemainingQuota: Math.ceil(TOTAL_MUSHAF_PAGES / 30),
      isCompleted: false,
    };
  }

  const now = new Date();
  const targetDate = new Date(plan.targetDate);
  const diffMs = targetDate.getTime() - now.getTime();
  const daysRemaining = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

  const pagesRemaining = Math.max(0, TOTAL_MUSHAF_PAGES - plan.currentPage);
  const dailyQuota = Math.max(1, Math.ceil(pagesRemaining / daysRemaining));
  const progressPercent = Math.min(100, Math.round((plan.currentPage / TOTAL_MUSHAF_PAGES) * 100));
  const todayRemainingQuota = Math.max(0, dailyQuota - (plan.todayPagesRead || 0));

  return {
    plan,
    totalPages: TOTAL_MUSHAF_PAGES,
    currentPage: plan.currentPage,
    pagesRemaining,
    progressPercent,
    daysRemaining,
    dailyQuota,
    todayPagesRead: plan.todayPagesRead || 0,
    todayRemainingQuota,
    isCompleted: plan.isCompleted || plan.currentPage >= TOTAL_MUSHAF_PAGES,
  };
}

/**
 * Deletes / resets the active plan
 */
export async function deleteKhatmahPlan(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KHATMAH_STORAGE_KEY);
  } catch {}
}
