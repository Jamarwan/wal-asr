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
        <View style={[styles.sheet, { backgroundColor: theme.card, borderColor: theme.borderGold, borderWidth: 1.5 }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: 'rgba(207, 174, 104, 0.35)' }, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={isRTL ? { alignItems: 'flex-end' } : undefined}>
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                {isRTL ? 'قراء القرآن الكريم' : language === 'en' ? 'Quran Reciters' : 'Récitateurs du Coran'}
              </Text>
              <Text style={[styles.subTitle, { color: theme.textSecondary }]}>
                {isRTL ? 'اختر القارئ للاستماع' : language === 'en' ? 'Choose a reciter for audio playback' : "Choisissez la voix pour l'écoute"}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.card, borderColor: theme.borderGold, borderWidth: 1 }]}
              accessibilityLabel={isRTL ? 'إغلاق' : 'Fermer'}
            >
              <Ionicons name="close" size={20} color={theme.borderGold} />
            </TouchableOpacity>
          </View>

          {/* List */}
          <FlatList
            data={RECITERS_CATALOG}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const isSelected = item.id === selectedReciterId;
              return (
                <TouchableOpacity
                  style={[
                    styles.reciterItem,
                    {
                      backgroundColor: isSelected
                        ? (theme.isDark ? 'rgba(70, 160, 129, 0.16)' : 'rgba(0, 121, 142, 0.10)')
                        : theme.card,
                      borderColor: isSelected ? theme.borderGold : (theme.isDark ? 'rgba(207, 174, 104, 0.22)' : 'rgba(207, 174, 104, 0.35)'),
                    },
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
                      <Text style={[styles.reciterName, { color: isSelected ? theme.gold : theme.textPrimary }]}>
                        {isRTL ? item.arabicName : item.name}
                      </Text>
                      {item.riwayah === 'warsh' && (
                        <View style={[styles.warshBadge, { backgroundColor: theme.isDark ? 'rgba(207, 174, 104, 0.18)' : 'rgba(207, 174, 104, 0.14)', borderColor: theme.borderGold, borderWidth: 1 }]}>
                          <Text style={[styles.warshText, { color: theme.isDark ? theme.goldLight : '#835E24' }]}>
                            {isRTL ? 'ورش عن نافع' : 'Warsh'}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.reciterSub, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                      {isRTL ? (item.riwayah === 'warsh' ? 'برواية ورش عن نافع' : 'برواية حفص عن عاصم') : item.sub}
                    </Text>
                    {!isRTL && (
                      <Text style={[styles.arabicName, { color: theme.textSecondary }]}>
                        {item.arabicName}
                      </Text>
                    )}
                  </View>

                  {isSelected ? (
                    <Ionicons name="checkmark-circle" size={24} color={theme.gold} />
                  ) : (
                    <Ionicons name="radio-button-off" size={22} color={theme.textSecondary} />
                  )}
                </TouchableOpacity>
              );
            }}
          />
        </View>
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
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: 16,
    gap: 10,
  },
  reciterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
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
  warshBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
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
