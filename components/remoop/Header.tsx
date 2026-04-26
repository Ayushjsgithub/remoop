import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Fonts } from '@/constants/theme';
import { UserProfile } from '@/utils/types';

interface HeaderProps {
  profile: UserProfile | null;
}

export const Header: React.FC<HeaderProps> = ({ 
  profile, 
}) => {
  const insets = useSafeAreaInsets();
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <View style={styles.outerContainer}>
      <Text style={styles.greetingSub}>{getGreeting()},</Text>
      <Text style={styles.greetingTitle}>{profile?.name || 'Friend'} 👋</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  greetingSub: {
    fontSize: 16,
    fontFamily: Fonts.medium,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  greetingTitle: {
    fontSize: 32,
    fontFamily: Fonts.extraBold,
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
});
