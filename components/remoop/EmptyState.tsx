import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Fonts } from '@/constants/theme';
import { Button } from './Button';
import { useAccentColor } from '@/context/ThemeColorContext';
import { hexToRgba } from '@/utils/colorUtils';

interface EmptyStateProps {
  onAdd: () => void;
  isFiltered?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ onAdd, isFiltered = false }) => {
  const { accentColor } = useAccentColor();
  
  const title = isFiltered ? "All Caught Up!" : "No Reminders Yet";
  const subtitle = isFiltered 
    ? "You don't have any reminders due for today. Check the Explore tab for upcoming tasks." 
    : "Add your first reminder to stay on top of your tasks.";
  const buttonTitle = isFiltered ? "Add New Reminder" : "Add First Reminder";

  return (
    <View style={styles.container}>
      <View style={[styles.iconCircle, { backgroundColor: hexToRgba(accentColor, 0.10) }]}>
        <Ionicons 
          name={isFiltered ? "checkmark-circle-outline" : "notifications-outline"} 
          size={40} 
          color={accentColor} 
        />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      <Button 
        title={buttonTitle}
        onPress={onAdd} 
        style={styles.button}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: Spacing.huge,
    paddingTop: Spacing.xl,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(168, 237, 197, 0.10)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontFamily: Fonts.bold,
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 16,
    lineHeight: 24,
    marginBottom: Spacing.xl,
    textAlign: 'center',
    fontFamily: Fonts.regular,
    paddingHorizontal: Spacing.xl,
  },
  button: {
    paddingHorizontal: Spacing.huge,
  },
});
