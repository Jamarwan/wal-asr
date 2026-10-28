import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { GoldBorderCard } from '../GoldBorderCard';
import { SupportedLanguage, toArabicDigits } from '../../lib/i18n/translations';
import {
  KhatmahPlan,
  KhatmahStats,
  getActiveKhatmahPlan,
  createKhatmahPlan,
  computeKhatmahStats,
  deleteKhatmahPlan,
} from '../../quran/khatmahService';

interface KhatmahModalProps {
  visible: boolean;
  onClose: () => void;
  onNavigateToPage: (page: number) => void;
  language?: SupportedLanguage;
}

export const KhatmahModal: React.FC<KhatmahModalProps> = ({
  visible,
  onClose,
  onNavigateToPage,
  language = 'fr',
}) => {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';
  const [stats, setStats] = useState<KhatmahStats>(() => computeKhatmahStats(null));
  const [isConfiguring, setIsConfiguring] = useState<boolean>(false);
  const [selectedDays, setSelectedDays] = useState<number>(30);

  const refreshPlan = async () => {
    const plan = await getActiveKhatmahPlan();
    setStats(computeKhatmahStats(plan));
    if (!plan) {
      setIsConfiguring(true);
    } else {
      setIsConfiguring(false);
    }
  };

  useEffect(() => {
    if (visible) {
      refreshPlan();
    }
  }, [visible]);

  const handleStartPlan = async (days: number) => {
    await createKhatmahPlan(days, stats.currentPage || 1);
    await refreshPlan();
    setIsConfiguring(false);
  };

  const handleResetPlan = async () => {
    await deleteKhatmahPlan();
    await refreshPlan();
    setIsConfiguring(true);
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={24}
            glow={true}
            innerBackgroundColor={isDark ? '#1C1E22' : '#F3EFEA'}
            contentStyle={styles.modalCard}
          >
            {/* Header */}
            <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.headerTitleWrap, isRTL && { flexDirection: 'row-reverse' }]}>
                <View
                  style={[
                    styles.tagBadge,
                    { backgroundColor: theme.badgeBg },
                  ]}
                >
                  <Ionicons name="flag" size={14} color="#F2E7D2" />
                  <Text style={styles.tagText}>{isRTL ? 'الختمة' : 'Khatmah'}</Text>
                </View>
                <Text style={[styles.arabicTitle, { color: theme.gold }]}>
                  ختمة القرآن الكريم
                </Text>
              </View>

              <TouchableOpacity
                onPress={onClose}
                style={[styles.closeBtn, { backgroundColor: isDark ? '#2A2D33' : '#E5DFD5' }]}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={isRTL ? 'إغلاق' : language === 'en' ? 'Close' : 'Fermer'}
              >
                <Ionicons name="close" size={20} color={isDark ? '#F2E7D2' : theme.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
              {isConfiguring ? (
                /* Plan Configurator */
                <View style={styles.configBox}>
                  <Text style={[styles.configHeading, { color: isDark ? '#F2E7D2' : theme.textPrimary }]}>
                    {isRTL ? 'خطّط لختم القرآن الكريم' : language === 'en' ? 'Plan a complete Quran reading' : 'Planifier une lecture complète'}
                  </Text>
                  <Text style={[styles.configSub, { color: isDark ? 'rgba(242, 231, 210, 0.75)' : theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL
                      ? `اختر المدة المناسبة لقراءة صفحات المصحف الـ${toArabicDigits(604)}، وسيُحسب وِردك اليومي تلقائياً.`
                      : language === 'en'
                      ? 'Choose how long you would like to take to read all 604 pages of the Holy Quran. Your daily reading target will be calculated automatically.'
                      : 'Définissez la durée souhaitée pour lire les 604 pages du Saint Coran. Le rythme quotidien sera calculé automatiquement.'}
                  </Text>

                  <View style={styles.optionsGrid}>
                    {[
                      {
                        days: 30,
                        title: isRTL ? `${toArabicDigits(30)} يوماً` : language === 'en' ? '30 Days' : '30 Jours',
                        sub: isRTL ? `نحو ${toArabicDigits(20)} صفحة يومياً (جزء واحد)` : language === 'en' ? '~20 pages / day (1 Juz)' : '~ 20 pages / jour (1 Juz)',
                        badge: isRTL ? 'رمضان' : 'Ramadan',
                      },
                      {
                        days: 60,
                        title: isRTL ? `${toArabicDigits(60)} يوماً` : language === 'en' ? '60 Days' : '60 Jours',
                        sub: isRTL ? `نحو ${toArabicDigits(10)} صفحات يومياً (نصف جزء)` : language === 'en' ? '~10 pages / day (1/2 Juz)' : '~ 10 pages / jour (1/2 Juz)',
                        badge: isRTL ? 'متوازن' : language === 'en' ? 'Balanced' : 'Équilibré',
                      },
                      {
                        days: 90,
                        title: isRTL ? `${toArabicDigits(90)} يوماً` : language === 'en' ? '90 Days' : '90 Jours',
                        sub: isRTL ? `نحو ${toArabicDigits(7)} صفحات يومياً (ربع جزء)` : language === 'en' ? '~7 pages / day (1/4 Juz)' : '~ 7 pages / jour (1 Quart)',
                        badge: isRTL ? 'مريح' : language === 'en' ? 'Relaxed' : 'Tranquille',
                      },
                    ].map((opt) => {
                      const isSelected = selectedDays === opt.days;
                      return (
                        <TouchableOpacity
                          key={opt.days}
                          onPress={() => setSelectedDays(opt.days)}
                          activeOpacity={0.8}
                          style={[
                            styles.optionCard,
                            {
                              backgroundColor: isSelected
                                ? theme.badgeBg
                                : isDark
                                ? '#25282F'
                                : '#E5DFD5',
                              borderColor: isSelected ? '#CFAE68' : 'rgba(207, 174, 104, 0.15)',
                            },
                          ]}
                        >
                          <View style={[styles.optionHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                            <Text
                              style={[
                                styles.optionTitle,
                                { color: isSelected ? '#F2E7D2' : theme.textPrimary },
                                isRTL && { textAlign: 'right' },
                              ]}
                            >
                              {opt.title}
                            </Text>
                            <View
                              style={[
                                styles.optionBadge,
                                {
                                  backgroundColor: isSelected
                                    ? 'rgba(207, 174, 104, 0.3)'
                                    : 'rgba(0, 0, 0, 0.1)',
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.optionBadgeText,
                                  { color: isSelected ? '#F2E7D2' : theme.textSecondary },
                                ]}
                              >
                                {opt.badge}
                              </Text>
                            </View>
                          </View>
                          <Text
                            style={[
                              styles.optionSub,
                              { color: isSelected ? 'rgba(242, 231, 210, 0.85)' : theme.textSecondary },
                              isRTL && { textAlign: 'right' },
                            ]}
                          >
                            {opt.sub}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <TouchableOpacity
                    style={[styles.primaryButton, { backgroundColor: theme.badgeBg }]}
                    onPress={() => handleStartPlan(selectedDays)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="sparkles" size={18} color="#F2E7D2" />
                    <Text style={styles.primaryButtonText}>
                      {isRTL ? 'ابدأ هذه الخطة' : language === 'en' ? 'Start this plan' : 'Démarrer ce plan'}
                    </Text>
                  </TouchableOpacity>

                  {stats.plan && (
                    <TouchableOpacity
                      style={styles.cancelConfigBtn}
                      onPress={() => setIsConfiguring(false)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.cancelConfigText, { color: theme.textSecondary }]}>
                        {isRTL ? 'العودة إلى الخطة الحالية' : language === 'en' ? 'Back to current plan' : 'Retour au plan en cours'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                /* Active Plan Dashboard */
                <View style={styles.dashboardBox}>
                  {/* Big Progress Counter */}
                  <View
                    style={[
                      styles.progressCard,
                      {
                        backgroundColor: isDark ? '#23262D' : '#E8E3DA',
                        borderColor: 'rgba(207, 174, 104, 0.3)',
                      },
                    ]}
                  >
                    <View style={styles.progressTopRow}>
                      <Text style={[styles.pageNumberBig, { color: theme.gold }, isRTL && { writingDirection: 'ltr' }]}>
                        {isRTL ? `صفحة ${toArabicDigits(stats.currentPage)}` : language === 'en' ? `Page ${stats.currentPage}` : `Page ${stats.currentPage}`}
                        <Text style={[styles.pageTotalSub, { color: theme.textSecondary }]}>
                          {isRTL ? ` / ${toArabicDigits(604)}` : ' / 604'}
                        </Text>
                      </Text>
                      <View
                        style={[
                          styles.percentBadge,
                          { backgroundColor: theme.badgeBg },
                        ]}
                      >
                        <Text style={[styles.percentText, isRTL && { writingDirection: 'ltr' }]}>
                          {isRTL ? `${toArabicDigits(stats.progressPercent)}٪` : `${stats.progressPercent}%`}
                        </Text>
                      </View>
                    </View>

                    {/* Progress Bar */}
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${stats.progressPercent}%`,
                            backgroundColor: theme.gold,
                          },
                        ]}
                      />
                    </View>

                    <View style={[styles.statsSummaryGrid, isRTL && { flexDirection: 'row-reverse' }]}>
                      <View style={styles.statCol}>
                        <Text style={[styles.statVal, { color: theme.textPrimary }]}>
                          {isRTL ? toArabicDigits(stats.dailyQuota) : stats.dailyQuota}
                        </Text>
                        <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                          {isRTL ? 'صفحة / يوم' : language === 'en' ? 'Pages / day' : 'Pages / jour'}
                        </Text>
                      </View>

                      <View style={styles.statCol}>
                        <Text style={[styles.statVal, { color: theme.textPrimary }]}>
                          {isRTL ? `${toArabicDigits(stats.daysRemaining)} يوم` : language === 'en' ? `${stats.daysRemaining} days` : `${stats.daysRemaining} j`}
                        </Text>
                        <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                          {isRTL ? 'متبقية' : language === 'en' ? 'Remaining' : 'Restants'}
                        </Text>
                      </View>

                      <View style={styles.statCol}>
                        <Text style={[styles.statVal, { color: theme.textPrimary }]}>
                          {isRTL ? toArabicDigits(stats.pagesRemaining) : stats.pagesRemaining}
                        </Text>
                        <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                          {isRTL ? 'صفحات للقراءة' : language === 'en' ? 'Pages to read' : 'Pages à lire'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Today's Quota Box */}
                  <View
                    style={[
                      styles.todayQuotaBox,
                      {
                        backgroundColor: isDark ? '#252930' : '#E3DDD4',
                        borderColor: 'rgba(207, 174, 104, 0.25)',
                      },
                    ]}
                  >
                    <View style={[styles.todayHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={20}
                        color={stats.todayRemainingQuota === 0 ? '#10B981' : theme.gold}
                      />
                      <Text style={[styles.todayTitle, { color: theme.textPrimary }]}>
                        {stats.todayRemainingQuota === 0
                          ? isRTL
                            ? 'اكتمل وِرد اليوم! 🎉'
                            : language === 'en'
                            ? "Today's goal completed! 🎉"
                            : "Objectif d'aujourd'hui atteint ! 🎉"
                          : isRTL
                          ? `وِرد اليوم: تبقّت ${toArabicDigits(stats.todayRemainingQuota)} صفحة`
                          : language === 'en'
                          ? `Today's goal: ${stats.todayRemainingQuota} page(s) remaining`
                          : `Objectif du jour : encore ${stats.todayRemainingQuota} page(s)`}
                      </Text>
                    </View>
                    <Text style={[styles.todaySub, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                      {isRTL
                        ? `قرأت ${toArabicDigits(stats.todayPagesRead)} صفحة اليوم من أصل ${toArabicDigits(stats.dailyQuota)} صفحة موصى بها.`
                        : language === 'en'
                        ? `You have read ${stats.todayPagesRead} of ${stats.dailyQuota} recommended pages today.`
                        : `${stats.todayPagesRead} page(s) lue(s) aujourd'hui sur les ${stats.dailyQuota} recommandées.`}
                    </Text>
                  </View>

                  {/* Action Buttons */}
                  <TouchableOpacity
                    style={[styles.primaryButton, { backgroundColor: theme.badgeBg }]}
                    onPress={() => {
                      onClose();
                      onNavigateToPage(stats.currentPage);
                    }}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="book-outline" size={18} color="#F2E7D2" />
                    <Text style={styles.primaryButtonText}>
                      {isRTL
                        ? `متابعة القراءة (صفحة ${toArabicDigits(stats.currentPage)})`
                        : language === 'en'
                        ? `Continue reading (Page ${stats.currentPage})`
                        : `Reprendre la lecture (Page ${stats.currentPage})`}
                    </Text>
                  </TouchableOpacity>

                  <View style={[styles.secondaryActionsRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <TouchableOpacity
                      style={[styles.secondaryButton, { borderColor: 'rgba(207, 174, 104, 0.3)' }]}
                      onPress={() => setIsConfiguring(true)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="create-outline" size={16} color={theme.textPrimary} />
                      <Text style={[styles.secondaryBtnText, { color: theme.textPrimary }]}>
                        {isRTL ? 'تغيير الخطة' : language === 'en' ? 'Change plan' : 'Changer le plan'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.secondaryButton, { borderColor: 'rgba(207, 174, 104, 0.3)' }]}
                      onPress={handleResetPlan}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="trash-outline" size={16} color="#EF4444" />
                      <Text style={[styles.secondaryBtnText, { color: '#EF4444' }]}>
                        {isRTL ? 'إعادة الضبط' : language === 'en' ? 'Reset' : 'Réinitialiser'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </ScrollView>
          </GoldBorderCard>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.70)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    maxHeight: '85%',
    width: '100%',
    paddingHorizontal: 10,
    paddingBottom: 20,
  },
  modalCard: {
    padding: 18,
    borderRadius: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  tagText: {
    color: '#F2E7D2',
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
  },
  arabicTitle: {
    fontFamily: 'Amiri_Bold',
    fontSize: 20,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingBottom: 10,
  },
  configBox: {
    paddingVertical: 4,
  },
  configHeading: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 18,
    marginBottom: 6,
  },
  configSub: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 16,
  },
  optionsGrid: {
    gap: 10,
    marginBottom: 20,
  },
  optionCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  optionTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 16,
  },
  optionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  optionBadgeText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 11,
  },
  optionSub: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    marginTop: 8,
  },
  primaryButtonText: {
    color: '#F2E7D2',
    fontFamily: 'Outfit_700Bold',
    fontSize: 15,
  },
  cancelConfigBtn: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 4,
  },
  cancelConfigText: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 13,
  },
  dashboardBox: {
    gap: 14,
  },
  progressCard: {
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  progressTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pageNumberBig: {
    fontFamily: 'Outfit_800ExtraBold',
    fontSize: 26,
  },
  pageTotalSub: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
  },
  percentBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  percentText: {
    color: '#F2E7D2',
    fontFamily: 'Outfit_700Bold',
    fontSize: 14,
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
    overflow: 'hidden',
    marginBottom: 16,
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  statsSummaryGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: 'rgba(207, 174, 104, 0.2)',
    paddingTop: 12,
  },
  statCol: {
    alignItems: 'center',
  },
  statVal: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 16,
  },
  statLabel: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  todayQuotaBox: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  todayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  todayTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 14,
  },
  todaySub: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 13,
  },
});
