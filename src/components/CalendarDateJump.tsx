import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Modal, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { GoldBorderCard } from './GoldBorderCard';
import {
  formatHijriUmmAlQura,
  hijriToGregorian,
  getHijriMonthLength,
  getSupportedGregorianRange,
} from '../lib/hijri';
import { toArabicDigits, SupportedLanguage } from '../lib/i18n/translations';
import { getLocationCalendarDate } from '../lib/timeZoneUtils';

type Ymd = { y: number; m: number; d: number };
type Mode = 'greg' | 'hijri';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Reçoit la date grégorienne choisie (jour civil du lieu). */
  onPick: (y: number, m: number, d: number) => void;
  language: SupportedLanguage;
  /** Date actuellement affichée (grégorienne) et son équivalent hégirien : valeurs de départ des champs. */
  gregorian: Ymd;
  hijri: Ymd;
  timeZone?: string;
  utcOffsetSeconds?: number;
}

const T = {
  fr: {
    title: 'Aller à une date', greg: 'Grégorien', hijri: 'Hégirien', day: 'Jour', month: 'Mois', year: 'Année',
    go: 'Afficher', cancel: 'Annuler', equals: 'Équivaut à',
    invalid: 'Date inexistante.', out: (a: string, b: string) => `Date hors de la plage prise en charge (du ${a} au ${b}).`,
    days: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
    months: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  },
  en: {
    title: 'Go to a date', greg: 'Gregorian', hijri: 'Hijri', day: 'Day', month: 'Month', year: 'Year',
    go: 'Show', cancel: 'Cancel', equals: 'Equals',
    invalid: 'This date does not exist.', out: (a: string, b: string) => `Date outside the supported range (${a} to ${b}).`,
    days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  },
  ar: {
    title: 'الانتقال إلى تاريخ', greg: 'ميلادي', hijri: 'هجري', day: 'اليوم', month: 'الشهر', year: 'السنة',
    go: 'عرض', cancel: 'إلغاء', equals: 'يوافق',
    invalid: 'هذا التاريخ غير موجود.', out: (a: string, b: string) => `التاريخ خارج النطاق المدعوم (من ${a} إلى ${b}).`,
    days: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
    months: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  },
} as const;

const digitsOnly = (v: string) => v.replace(/[^0-9٠-٩]/g, '').replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660));

export function CalendarDateJump({ visible, onClose, onPick, language, gregorian, hijri, timeZone, utcOffsetSeconds = 0 }: Props) {
  const { theme } = useTheme();
  const t = T[language] ?? T.fr;
  const isRTL = language === 'ar';
  const [mode, setMode] = useState<Mode>('greg');
  const [d, setD] = useState('');
  const [m, setM] = useState('');
  const [y, setY] = useState('');

  const fill = (md: Mode) => {
    const v = md === 'greg' ? gregorian : hijri;
    setD(String(v.d)); setM(String(v.m)); setY(String(v.y));
  };
  useEffect(() => {
    if (visible) { setMode('greg'); fill('greg'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const range = useMemo(() => getSupportedGregorianRange(), []);
  const fmtIso = (dt: Date) => {
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${dt.getUTCFullYear()}`;
  };
  const num = (n: number | string) => (isRTL ? toArabicDigits(n) : String(n));

  /** Résultat : date grégorienne cible + texte de l'équivalent, ou message d'erreur. */
  const result = useMemo(() => {
    const dn = parseInt(d, 10), mn = parseInt(m, 10), yn = parseInt(y, 10);
    if (!d || !m || !y || Number.isNaN(dn) || Number.isNaN(mn) || Number.isNaN(yn)) return { ok: false as const, msg: '' };
    if (mode === 'greg') {
      const dt = new Date(Date.UTC(yn, mn - 1, dn));
      if (mn < 1 || mn > 12 || dn < 1 || dt.getUTCFullYear() !== yn || dt.getUTCMonth() !== mn - 1 || dt.getUTCDate() !== dn) {
        return { ok: false as const, msg: t.invalid };
      }
      if (dt < range.start || dt > range.end) return { ok: false as const, msg: t.out(fmtIso(range.start), fmtIso(range.end)) };
      const h = formatHijriUmmAlQura(getLocationCalendarDate(yn, mn, dn, timeZone, utcOffsetSeconds), language, 0, timeZone, utcOffsetSeconds);
      return { ok: true as const, g: { y: yn, m: mn, d: dn }, text: isRTL ? `${num(h.day)} ${h.monthNameAr} ${num(h.year)} هـ` : `${h.day} ${h.monthName} ${h.year}` };
    }
    if (mn < 1 || mn > 12) return { ok: false as const, msg: t.invalid };
    const len = getHijriMonthLength(yn, mn);
    if (len === null) return { ok: false as const, msg: t.out(fmtIso(range.start), fmtIso(range.end)) };
    const g = hijriToGregorian(yn, mn, dn);
    if (!g) return { ok: false as const, msg: t.invalid };
    const wd = g.getUTCDay();
    return {
      ok: true as const,
      g: { y: g.getUTCFullYear(), m: g.getUTCMonth() + 1, d: g.getUTCDate() },
      text: `${t.days[wd]} ${num(g.getUTCDate())} ${t.months[g.getUTCMonth()]} ${num(g.getUTCFullYear())}`,
    };
  }, [d, m, y, mode, language, timeZone, utcOffsetSeconds, range]); // eslint-disable-line react-hooks/exhaustive-deps

  const switchMode = (md: Mode) => { setMode(md); fill(md); };
  const submit = () => {
    if (!result.ok) return;
    onPick(result.g.y, result.g.m, result.g.d);
    onClose();
  };

  const field = (label: string, value: string, set: (v: string) => void, max: number, flex: number) => (
    <View style={{ flex }}>
      <Text style={[styles.label, { color: theme.textMuted }, isRTL && { textAlign: 'right' }]}>{label}</Text>
      <TextInput
        value={isRTL ? toArabicDigits(value) : value}
        onChangeText={(v) => set(digitsOnly(v).slice(0, max))}
        keyboardType="number-pad"
        maxLength={max}
        selectTextOnFocus
        style={[styles.input, { color: theme.textPrimary, borderColor: theme.cardBorder, backgroundColor: theme.cardAlt }]}
        onSubmitEditing={submit}
        returnKeyType="done"
      />
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <GoldBorderCard borderWidth={1.5} borderRadius={18} angle="diagonal" innerBackgroundColor={theme.cardAlt} style={{ alignSelf: 'stretch' }} contentStyle={{ padding: 16, gap: 12 }}>
          <View style={[styles.row, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="calendar-outline" size={16} color={theme.gold} />
            <Text style={[styles.title, { color: theme.textPrimary }]}>{t.title}</Text>
          </View>

          <View style={[styles.row, { gap: 8 }, isRTL && { flexDirection: 'row-reverse' }]}>
            {(['greg', 'hijri'] as Mode[]).map((md) => (
              <TouchableOpacity
                key={md}
                onPress={() => switchMode(md)}
                activeOpacity={0.75}
                style={[styles.modeBtn, { borderColor: theme.gold, backgroundColor: mode === md ? '#f2e7d2' : 'transparent' }]}
              >
                <Text style={{ fontFamily: 'Outfit_700Bold', fontSize: 12, fontWeight: '800', color: mode === md ? theme.badgeBg : theme.textPrimary }}>
                  {md === 'greg' ? t.greg : t.hijri}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={[styles.row, { gap: 8 }, isRTL && { flexDirection: 'row-reverse' }]}>
            {field(t.day, d, setD, 2, 1)}
            {field(t.month, m, setM, 2, 1)}
            {field(t.year, y, setY, 4, 1.4)}
          </View>

          <View style={styles.resultBox}>
            {result.ok ? (
              <Text style={[styles.result, { color: theme.gold }]}>
                {t.equals} : <Text style={{ color: theme.textPrimary }}>{result.text}</Text>
              </Text>
            ) : (
              <Text style={[styles.result, { color: theme.textMuted }]}>{result.msg}</Text>
            )}
          </View>

          <View style={[styles.row, { gap: 8, justifyContent: 'flex-end' }, isRTL && { flexDirection: 'row-reverse' }]}>
            <TouchableOpacity onPress={onClose} style={[styles.actionBtn, { borderColor: theme.cardBorder }]}>
              <Text style={{ color: theme.textSecondary, fontFamily: 'Outfit_700Bold', fontSize: 12 }}>{t.cancel}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={submit}
              disabled={!result.ok}
              style={[styles.actionBtn, { borderColor: theme.gold, backgroundColor: theme.badgeBg, opacity: result.ok ? 1 : 0.4 }]}
            >
              <Text style={{ color: '#f2e7d2', fontFamily: 'Outfit_700Bold', fontSize: 12, fontWeight: '800' }}>{t.go}</Text>
            </TouchableOpacity>
          </View>
        </GoldBorderCard>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 14, fontFamily: 'Outfit_700Bold', fontWeight: '800', letterSpacing: 0.3 },
  modeBtn: { flex: 1, height: 32, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 10.5, fontFamily: 'Outfit_700Bold', marginBottom: 4, letterSpacing: 0.4 },
  input: { height: 42, borderWidth: 1, borderRadius: 10, textAlign: 'center', fontSize: 16, fontFamily: 'Outfit_700Bold', paddingVertical: 0 },
  resultBox: { minHeight: 36, justifyContent: 'center' },
  result: { fontSize: 13, fontFamily: 'Outfit_700Bold', fontWeight: '700' },
  actionBtn: { height: 32, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
