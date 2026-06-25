import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import { QuickTodo } from '@/utils/types';
import { useAccentColor } from '@/context/ThemeColorContext';
import { useHaptics } from '@/hooks/useHaptics';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, { 
  useAnimatedStyle, 
  useSharedValue, 
  withSpring, 
  runOnJS,
  withTiming,
  FadeInRight,
  FadeOutLeft
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = -80;

interface QuickTodoItemProps {
  todo: QuickTodo;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export const QuickTodoItem: React.FC<QuickTodoItemProps> = ({ todo, onToggle, onDelete }) => {
  const { accentColor } = useAccentColor();
  const { impact } = useHaptics();

  const translateX = useSharedValue(0);
  const itemHeight = useSharedValue(undefined);

  const isResetToday = todo.resetAt && 
    new Date(todo.resetAt).setHours(0,0,0,0) === new Date().setHours(0,0,0,0);

  const handleToggle = () => {
    impact('light');
    onToggle(todo.id);
  };

  const panGesture = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .onUpdate((event) => {
      translateX.value = Math.min(0, event.translationX);
    })
    .onEnd((event) => {
      if (event.translationX < SWIPE_THRESHOLD) {
        translateX.value = withTiming(-SCREEN_WIDTH, { duration: 200 }, (finished) => {
          if (finished) {
            runOnJS(onDelete)(todo.id);
            runOnJS(impact)('heavy');
          }
        });
      } else {
        translateX.value = withSpring(0);
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const deleteIconStyle = useAnimatedStyle(() => ({
    opacity: withTiming(translateX.value < -40 ? 1 : 0),
    transform: [{ scale: withSpring(translateX.value < -60 ? 1.2 : 1) }],
  }));

  return (
    <View style={styles.wrapper}>
      <Animated.View style={[styles.deleteBackground, deleteIconStyle]}>
        <Ionicons name="trash-outline" size={24} color={Colors.palette.red} />
      </Animated.View>
      <GestureDetector gesture={panGesture}>
        <Animated.View 
          entering={FadeInRight.duration(300)}
          exiting={FadeOutLeft.duration(200)}
          style={[styles.container, animatedStyle]}
        >
          <TouchableOpacity 
            style={styles.touchable}
            activeOpacity={0.7}
            onPress={handleToggle}
          >
            <View style={[
              styles.checkbox, 
              todo.completed && { backgroundColor: accentColor, borderColor: accentColor }
            ]}>
              {todo.completed && <Ionicons name="checkmark" size={14} color="#000" />}
            </View>
            <View style={styles.textContainer}>
              <View style={styles.textRow}>
                <Text style={[styles.text, todo.completed && styles.textCompleted]}>
                  {todo.text}
                </Text>
                {(!todo.completed && isResetToday) && (
                  <View style={[styles.freshBadge, { backgroundColor: accentColor + '20' }]}>
                    <Text style={[styles.freshText, { color: accentColor }]}>NEW DAY</Text>
                  </View>
                )}
              </View>
            </View>
            {todo.isDaily && (
              <Ionicons 
                name="repeat" 
                size={14} 
                color={todo.completed ? Colors.textMuted : accentColor} 
              />
            )}
          </TouchableOpacity>
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    marginBottom: Spacing.sm,
  },
  deleteBackground: {
    position: 'absolute',
    right: Spacing.lg,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    width: 60,
  },
  container: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  touchable: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.textMuted,
    marginRight: Spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
  },
  textRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  text: {
    fontSize: 15,
    fontFamily: Fonts.medium,
    color: Colors.textPrimary,
  },
  textCompleted: {
    color: Colors.textMuted,
    textDecorationLine: 'line-through',
  },
  freshBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  freshText: {
    fontSize: 9,
    fontFamily: Fonts.bold,
  },
});
