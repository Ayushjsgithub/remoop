import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import { useAccentColor } from '@/context/ThemeColorContext';
import { hexToRgba } from '@/utils/colorUtils';

interface SummaryBannerProps {
  count: number;
  onDismiss?: () => void;
}

export const SummaryBanner: React.FC<SummaryBannerProps> = ({ count, onDismiss }) => {
  const { accentColor } = useAccentColor();
  if (count === 0) return null;

  return (
    <View style={[styles.container, { backgroundColor: hexToRgba(accentColor, 0.10), borderColor: hexToRgba(accentColor, 0.25) }]}>
      <View style={styles.left}>
        <View style={[styles.iconCircle, { backgroundColor: hexToRgba(accentColor, 0.15) }]}>
          <Text style={styles.emojiText}>💬</Text>
        </View>
        <Text style={[styles.text, { color: accentColor }]}>You have {count} reminders today.</Text>
      </View>
      <TouchableOpacity onPress={onDismiss} style={styles.dismiss}>
        <Ionicons name="close" size={20} color={accentColor} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(168, 237, 197, 0.10)',
    marginHorizontal: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.huge,
    borderWidth: 1,
    borderColor: 'rgba(168, 237, 197, 0.25)',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  emojiText: {
    fontSize: 14,
  },
  text: {
    color: Colors.pastelMint,
    fontSize: 14,
    fontFamily: Fonts.bold,
  },
  dismiss: {
    padding: Spacing.xs,
  },
});
