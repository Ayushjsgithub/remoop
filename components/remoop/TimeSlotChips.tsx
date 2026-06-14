import React from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet 
} from 'react-native';
import { useHaptics } from '@/hooks/useHaptics';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import { useAccentColor } from '@/context/ThemeColorContext';
import { hexToRgba } from '@/utils/colorUtils';

export type TimeSlot = 'morning' | 'noon' | 'evening' | 'night' | 'custom';

interface TimeOption {
  label: string;
  value: TimeSlot;
  time: string;
  icon: string;
}

const OPTIONS: TimeOption[] = [
  { label: 'Morning', value: 'morning', time: '08:00', icon: '🌅' },
  { label: 'Noon', value: 'noon', time: '12:00', icon: '☀️' },
  { label: 'Evening', value: 'evening', time: '18:00', icon: '🌆' },
  { label: 'Night', value: 'night', time: '22:00', icon: '🌙' },
  { label: 'Custom', value: 'custom', time: '--:--', icon: '⏰' },
];

interface TimeSlotChipsProps {
  selectedValue: TimeSlot | null;
  onSelect: (value: TimeSlot) => void;
}

export const TimeSlotChips: React.FC<TimeSlotChipsProps> = ({ 
  selectedValue, 
  onSelect 
}) => {
  const { accentColor } = useAccentColor();
  const { impact } = useHaptics();
  
  const handleSelect = (value: TimeSlot) => {
    impact();
    onSelect(value);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Time of Day</Text>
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
              <Text style={styles.icon}>{option.icon}</Text>
              <View>
                <Text style={[
                  styles.chipText,
                  isActive ? { color: accentColor } : styles.inactiveChipText
                ]}>
                  {option.label}
                </Text>
                <Text style={styles.timeText}>{option.time}</Text>
              </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    minWidth: '45%',
  },
  icon: {
    fontSize: 20,
    marginRight: Spacing.sm,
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
  timeText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: Fonts.regular,
  },
  inactiveChipText: {
    color: Colors.textSecondary,
  },
});
