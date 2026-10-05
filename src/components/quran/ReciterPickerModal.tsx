import React from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { RECITERS_CATALOG } from '../../quran/recitersCatalog';
import { Reciter } from '../../quran/types';
import { GoldBorderCard } from '../GoldBorderCard';
import { SupportedLanguage } from '../../lib/i18n/translations';

interface Props {
  visible: boolean;
  selectedReciterId: string;
  onSelect: (reciter: Reciter) => void;
  onClose: () => void;
  language?: SupportedLanguage;
}

export const ReciterPickerModal: React.FC<Props> = ({
  visible,
  selectedReciterId,
  onSelect,
  onClose,
  language = 'fr',
}) => {
  if (!visible) return null;
  const { theme } = useTheme();
  const isRTL = language === 'ar';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={26}
          innerBackgroundColor={theme.card}
          style={{ maxHeight: '75%', width: '100%' }}
          contentStyle={{ paddingBottom: 24 }}
        >
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.borderGold, borderBottomWidth: 1.5 }, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={isRTL ? { alignItems: 'flex-end' } : undefined}>
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                {isRTL ? 'قراء القرآن الكريم' : language === 'en' ? 'Quran Reciters' : 'Récitateurs du Coran'}
              </Text>
              <Text style={[styles.subTitle, { color: theme.textSecondary }]}>
                {isRTL ? 'اختر القارئ للاستماع' : language === 'en' ? 'Choose a reciter for audio playback' : "Choisissez la voix pour l'écoute"}
              </Text>
            </View>
            <GoldBorderCard
              borderWidth={1}
              borderRadius={18}
              innerBackgroundColor={theme.card}
            >
              <TouchableOpacity
                onPress={onClose}
                style={styles.closeBtnInner}
                accessibilityLabel={isRTL ? 'إغلاق' : 'Fermer'}
              >
                <Ionicons name="close" size={20} color={theme.borderGold} />
              </TouchableOpacity>
            </GoldBorderCard>
          </View>

          {/* List */}
          <FlatList
            data={RECITERS_CATALOG}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const isSelected = item.id === selectedReciterId;
              return (
                <GoldBorderCard
                  borderWidth={isSelected ? 1.5 : 1}
                  borderRadius={14}
                  glow={isSelected}
                  innerBackgroundColor={
                    isSelected
                      ? theme.badgeBg
                      : theme.card
                  }
                  style={{ marginBottom: 8 }}
                >
                  <TouchableOpacity
                    style={[
                      styles.reciterItemInner,
                      isRTL && { flexDirection: 'row-reverse' },
                    ]}
                    onPress={() => {
                      onSelect(item);
                      onClose();
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.reciterInfo, isRTL ? { paddingRight: 0, paddingLeft: 10, alignItems: 'flex-end' } : undefined]}>
                      <View style={[styles.nameRow, isRTL && { flexDirection: 'row-reverse' }]}>
                        <Text style={[styles.reciterName, { color: isSelected ? '#F2E7D2' : theme.textPrimary }]}>
                          {isRTL ? item.arabicName : item.name}
                        </Text>
                        {item.riwayah === 'warsh' && (
                          <GoldBorderCard
                            borderWidth={1}
                            borderRadius={6}
                            innerBackgroundColor={theme.isDark ? '#2b2416' : '#fdf8ee'}
                          >
                            <View style={styles.warshBadgeInner}>
                              <Text style={[styles.warshText, { color: theme.isDark ? theme.goldLight : '#835E24' }]}>
                                {isRTL ? 'ورش عن نافع' : 'Warsh'}
                              </Text>
                            </View>
                          </GoldBorderCard>
                        )}
                      </View>
                      <Text style={[styles.reciterSub, { color: isSelected ? 'rgba(242, 231, 210, 0.85)' : theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                        {isRTL ? (item.riwayah === 'warsh' ? 'برواية ورش عن نافع' : 'برواية حفص عن عاصم') : item.sub}
                      </Text>
                      {!isRTL && (
                        <Text style={[styles.arabicName, { color: isSelected ? '#F2E7D2' : theme.textSecondary }]}>
                          {item.arabicName}
                        </Text>
                      )}
                    </View>

                    {isSelected ? (
                      <Ionicons name="checkmark-circle" size={24} color="#F2E7D2" />
                    ) : (
                      <Ionicons name="radio-button-off" size={22} color={theme.textSecondary} />
                    )}
                  </TouchableOpacity>
                </GoldBorderCard>
              );
            }}
          />
        </GoldBorderCard>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '75%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  subTitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  closeBtnInner: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: 16,
    gap: 10,
  },
  reciterItemInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },
  reciterInfo: {
    flex: 1,
    paddingRight: 10,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reciterName: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  warshBadgeInner: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  warshText: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  reciterSub: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  arabicName: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    marginTop: 4,
    textAlign: 'left',
  },
});
