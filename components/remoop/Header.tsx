import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import Animated, {
  SharedValue,
  useAnimatedStyle,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { Colors, Spacing, Fonts, Radius } from '@/constants/theme';
import { hexToRgba } from '@/utils/colorUtils';
import { useHaptics } from '@/hooks/useHaptics';
import { Ionicons } from '@expo/vector-icons';
import { UserProfile } from '@/utils/types';

interface HeaderStats {
  total: number;
  tomorrow: number;
  month: number;
  todos: number;
}

interface HeaderProps {
  profile: UserProfile | null;
  scrollY?: SharedValue<number>;
  stats?: HeaderStats;
  onPressStat?: (key: 'total' | 'tomorrow' | 'month' | 'todos') => void;
}

const COLLAPSE_DISTANCE = 80;

export const Header: React.FC<HeaderProps> = ({ 
  profile, 
  scrollY,
  stats,
  onPressStat,
}) => {
  const { impact } = useHaptics();
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const containerAnimatedStyle = useAnimatedStyle(() => {
    const y = scrollY?.value ?? 0;
    return {
      paddingTop: interpolate(y, [0, COLLAPSE_DISTANCE], [Spacing.xl, Spacing.sm], Extrapolation.CLAMP),
      paddingBottom: interpolate(y, [0, COLLAPSE_DISTANCE], [Spacing.md, Spacing.sm], Extrapolation.CLAMP),
    };
  });

  const greetingScaleStyle = useAnimatedStyle(() => {
    const y = scrollY?.value ?? 0;
    const scale = interpolate(y, [0, COLLAPSE_DISTANCE], [1, 0.65], Extrapolation.CLAMP);
    return {
      transform: [{ scale }],
      transformOrigin: 'left center',
    };
  });

  const pillsAnimatedStyle = useAnimatedStyle(() => {
    const y = scrollY?.value ?? 0;
    const progress = interpolate(y, [COLLAPSE_DISTANCE * 0.35, COLLAPSE_DISTANCE * 1.1], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: progress,
      transform: [
        { translateX: interpolate(progress, [0, 1], [16, 0], Extrapolation.CLAMP) },
        { scale: interpolate(progress, [0, 1], [0.85, 1], Extrapolation.CLAMP) },
      ],
    };
  });

  const handlePillPress = (key: 'total' | 'tomorrow' | 'month' | 'todos') => {
    impact('light');
    onPressStat?.(key);
  };

  return (
    <Animated.View style={[styles.outerContainer, containerAnimatedStyle]}>
      <View style={styles.row}>
        <Animated.View style={[styles.greetingCol, greetingScaleStyle]}>
          <Text style={styles.greetingSub}>{getGreeting()},</Text>
          <Text style={styles.greetingTitle} numberOfLines={1}>
            {profile?.name || 'Friend'} 👋
          </Text>
        </Animated.View>
        {stats && (
          <Animated.View style={[styles.pillsRow, pillsAnimatedStyle]}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => handlePillPress('total')}
              style={[
                styles.pill,
                {
                  backgroundColor: Colors.pastelLavender,
                  borderColor: Colors.pastelLavender,
                },
              ]}
            >
              <Ionicons name="albums-outline" size={11} color="#000000" />
              <Text style={[styles.pillText, { color: '#000000' }]}>{stats.total}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => handlePillPress('tomorrow')}
              style={[
                styles.pill,
                {
                  backgroundColor: Colors.pastelMint,
                  borderColor: Colors.pastelMint,
                },
              ]}
            >
              <Ionicons name="calendar-outline" size={11} color="#000000" />
              <Text style={[styles.pillText, { color: '#000000' }]}>{stats.tomorrow}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => handlePillPress('month')}
              style={[
                styles.pill,
                {
                  backgroundColor: Colors.pastelPeach,
                  borderColor: Colors.pastelPeach,
                },
              ]}
            >
              <Ionicons name="time-outline" size={11} color="#000000" />
              <Text style={[styles.pillText, { color: '#000000' }]}>{stats.month}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => handlePillPress('todos')}
              style={[
                styles.pill,
                {
                  backgroundColor: Colors.pastelSky,
                  borderColor: Colors.pastelSky,
                },
              ]}
            >
              <Ionicons name="checkbox-outline" size={11} color="#000000" />
              <Text style={[styles.pillText, { color: '#000000' }]}>{stats.todos}</Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.background,
    borderBottomLeftRadius: Radius.xl,
    borderBottomRightRadius: Radius.xl,
    overflow: 'hidden',
    zIndex: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  greetingCol: {
    flexShrink: 1,
  },
  greetingSub: {
    fontSize: 16,
    fontFamily: Fonts.medium,
    color: Colors.textSecondary,
    marginBottom: 1,
  },
  greetingTitle: {
    fontSize: 32,
    fontFamily: Fonts.extraBold,
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  pillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
});
