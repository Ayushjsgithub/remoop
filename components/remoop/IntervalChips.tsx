import React from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  StyleSheet 
} from 'react-native';
import { useHaptics } from '@/hooks/useHaptics';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import { useAccentColor } from '@/context/ThemeColorContext';
import { hexToRgba } from '@/utils/colorUtils';

interface IntervalOption {
  label: string;
  value: number;
}

const OPTIONS: IntervalOption[] = [
  { label: 'Once', value: 0 },
  { label: 'Daily', value: 1 },
  { label: '2 Days', value: 2 },
  { label: 'Weekly', value: 7 },
  { label: 'Monthly', value: 30 },
  { label: 'Custom', value: -1 },
];

interface IntervalChipsProps {
  selectedValue: number;
  onSelect: (value: number) => void;
}

export const IntervalChips: React.FC<IntervalChipsProps> = ({ 
  selectedValue, 
  onSelect 
}) => {
  const { accentColor } = useAccentColor();
  const { impact } = useHaptics();

  const handleSelect = (value: number) => {
    impact();
    onSelect(value);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Interval</Text>
      <View style={styles.gridContent}>
        {OPTIONS.map((option) => {
          const isActive = selectedValue === option.value;
          return (
            <TouchableOpacity
              key={option.value}
              activeOpacity={0.7}
              onPress={() => handleSelect(option.value)}
              style={[
                styles.chip,
                isActive 
                  ? [styles.activeChip, { borderColor: accentColor, backgroundColor: hexToRgba(accentColor, 0.12) }] 
                  : styles.inactiveChip
              ]}
            >
              <Text style={[
                styles.chipText,
                isActive ? { color: accentColor } : styles.inactiveChipText
              ]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.xl,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontFamily: Fonts.medium,
    marginBottom: Spacing.md,
    marginLeft: Spacing.xs,
  },
  gridContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    paddingLeft: Spacing.xs,
  },
  chip: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
  },
  inactiveChip: {
    backgroundColor: Colors.surfaceRaised,
    borderColor: Colors.border,
  },
  activeChip: {
    backgroundColor: 'rgba(168, 237, 197, 0.12)',
    borderColor: Colors.pastelMint,
  },
  chipText: {
    fontSize: 14,
    fontFamily: Fonts.bold,
  },
  inactiveChipText: {
    color: Colors.textSecondary,
  },
  activeChipText: {
    color: Colors.pastelMint,
  },
});
