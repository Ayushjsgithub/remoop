import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Spacing, Fonts } from '@/constants/theme';
import { useAccentColor } from '@/context/ThemeColorContext';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ 
  title, 
  actionLabel = 'See All', 
  onAction 
}) => {
  const { accentColor } = useAccentColor();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {onAction && (
        <TouchableOpacity onPress={onAction}>
          <Text style={[styles.action, { color: accentColor }]}>{actionLabel} ›</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 22,
    fontFamily: Fonts.extraBold,
    color: Colors.textPrimary,
  },
  action: {
    fontSize: 14,
    color: Colors.pastelMint,
    fontFamily: Fonts.bold,
  },
});
