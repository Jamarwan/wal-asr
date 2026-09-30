// Extrait le lever du soleil (Chourouq) et le coucher (Maghrib) d'un résultat de prayerService.
// Tolérant sur la forme : champ direct ou élément de prayer.prayers, en Date / timestamp / "HH:MM".

function toDate(v: any, base: Date): Date | null {
    if (!v) return null;
    if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
    if (typeof v === 'number') {
        const d = new Date(v);
        return isNaN(d.getTime()) ? null : d;
    }
    if (typeof v === 'string') {
        const m = v.match(/^(\d{1,2}):(\d{2})/);
        if (m && !v.includes('T')) {
            const d = new Date(base);
            d.setHours(Number(m[1]), Number(m[2]), 0, 0);
            return d;
        }
        const d = new Date(v);
        return isNaN(d.getTime()) ? null : d;
    }
    return null;
}

function fromItem(item: any, base: Date): Date | null {
    return toDate(item?.date ?? item?.time ?? item?.timestamp ?? item?.value, base);
}

export function getSunTimes(
    prayer: any,
    base: Date = new Date()
): { sunrise: Date | null; sunset: Date | null } {
    const find = (keys: string[]): Date | null => {
        for (const k of keys) {
            const d = toDate(prayer?.[k], base);
            if (d) return d;
        }
        const list = Array.isArray(prayer?.prayers) ? prayer.prayers : [];
        for (const item of list) {
            const id = String(item?.key ?? item?.id ?? item?.name ?? '').toLowerCase();
            if (keys.includes(id)) {
                const d = fromItem(item, base);
                if (d) return d;
            }
        }
        return null;
    };

    return {
        sunrise: find(['sunrise', 'shuruk', 'chourouq']),
        sunset: find(['maghrib', 'sunset']),
    };
}