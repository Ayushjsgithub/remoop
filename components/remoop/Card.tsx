import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Fonts, Shadows, Radius } from '@/constants/theme';
import { Reminder } from '@/utils/types';
import { formatDueDate, formatInterval, formatNotificationTime, isDueNowOrPast } from '@/utils/date';
import { getEmojiForTitle } from '@/utils/emojiUtils';
import { useAccentColor } from '@/context/ThemeColorContext';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withTiming, 
  runOnJS,
  withSpring,
  withSequence,
  withDelay,
  LinearTransition,
  FadeIn,
  FadeOutLeft
} from 'react-native-reanimated';
import { useHaptics } from '@/hooks/useHaptics';
import Svg, { Defs, Pattern, Rect, Path } from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = -80;

interface CardProps {
  reminder: Reminder;
  completions?: number;
  daysActive?: number;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onComplete: (id: string) => void;
  onSnooze?: (id: string) => void;
  onTriggerConfetti?: (x: number, y: number) => void;
}

export const CarbonFiberBackground = () => (
  <View style={StyleSheet.absoluteFill}>
    <Svg width="100%" height="100%">
      <Defs>
        <Pattern
          id="carbonPattern"
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          viewBox="0 0 10 10"
        >
          <Rect width="10" height="10" fill="#0A0A0A" />
          <Path 
            d="M-2,2 l4,-4 M0,10 l10,-10 M8,12 l4,-4" 
            stroke="#161616" 
            strokeWidth="3" 
          />
          <Path 
            d="M-2,8 l4,4 M0,0 l10,10 M8,-2 l4,4" 
            stroke="#0F0F0F" 
            strokeWidth="1" 
          />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#carbonPattern)" />
    </Svg>
    <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.1)' }]} />
  </View>
);

export const Card: React.FC<CardProps> = ({ 
  reminder, 
  completions = 0,
  daysActive = 0,
  onEdit, 
  onDelete,
  onComplete,
  onSnooze,
  onTriggerConfetti
}) => {
  const { accentColor } = useAccentColor();
  const { impact, notification } = useHaptics();

  const translateX = useSharedValue(0);
  const timeScale = useSharedValue(1);
  const badgeOpacity = useSharedValue(0);
  const badgeTranslateY = useSharedValue(0);
  const prevDueDateRef = useRef(reminder.nextDueDate);

  const dueDateText = formatDueDate(reminder.nextDueDate);
  const timeText = formatNotificationTime(reminder.nextDueDate);
  const intervalText = formatInterval(reminder.intervalDays);
  const emoji = reminder.customEmoji || getEmojiForTitle(reminder.title);

  useEffect(() => {
    if (prevDueDateRef.current !== reminder.nextDueDate) {
      const diffMs = reminder.nextDueDate - prevDueDateRef.current;
      prevDueDateRef.current = reminder.nextDueDate;
      // Trigger pop animation when time is snoozed/updated
      if (diffMs > 0 && diffMs <= 2 * 60 * 60 * 1000) {
        timeScale.value = withSequence(
          withSpring(1.14, { damping: 10, stiffness: 260 }),
          withSpring(1, { damping: 14, stiffness: 180 })
        );
        badgeTranslateY.value = 0;
        badgeOpacity.value = 1;
        badgeTranslateY.value = withTiming(-22, { duration: 900 });
        badgeOpacity.value = withDelay(500, withTiming(0, { duration: 500 }));
      }
    }
  }, [reminder.nextDueDate]);

  const timeTagAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: timeScale.value }],
  }));

  const snoozeBadgeAnimatedStyle = useAnimatedStyle(() => ({
    opacity: badgeOpacity.value,
    transform: [{ translateY: badgeTranslateY.value }],
  }));

  const handleComplete = (event: any) => {
    notification();
    const { pageX, pageY } = event.nativeEvent;
    if (onTriggerConfetti) {
      onTriggerConfetti(pageX, pageY);
    }
    onComplete(reminder.id);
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
            runOnJS(onDelete)(reminder.id);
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

  const isDue = isDueNowOrPast(reminder.nextDueDate);

  return (
    <View style={styles.wrapper}>
      <Animated.View style={[styles.deleteBackground, deleteIconStyle]}>
        <Ionicons name="trash-outline" size={24} color={Colors.palette.red} />
      </Animated.View>
      <GestureDetector gesture={panGesture}>
        <Animated.View 
          entering={FadeIn.duration(400)}
          exiting={FadeOutLeft.duration(200)}
          layout={LinearTransition.springify().damping(18).stiffness(120)} 
          style={[styles.card, animatedStyle]}
        >
          <CarbonFiberBackground />
          <View style={styles.content}>
            <View style={styles.header}>
              <View style={styles.emojiContainer}>
                <Text style={styles.emojiText}>{emoji}</Text>
              </View>
              <View style={styles.info}>
                <Text style={styles.title}>{reminder.title}</Text>
                <View style={styles.statsRow}>
                  <Text style={styles.statLine}>
                    <Ionicons name="stats-chart" size={10} color={Colors.textMuted} /> {completions} done
                  </Text>
                  {completions > 0 && (
                    <>
                      <Text style={styles.statSeparator}>•</Text>
                      <Text style={[styles.statLine, { color: accentColor }]}>
                        <Ionicons name="flame" size={10} color={accentColor} /> {completions} streak
                      </Text>
                    </>
                  )}
                  <Text style={styles.statSeparator}>•</Text>
                  <Text style={styles.statLine}>
                    <Ionicons name="calendar" size={10} color={Colors.textMuted} /> {daysActive}d active
                  </Text>
                </View>
              </View>
              
              <TouchableOpacity 
                style={styles.editBtn} 
                onPress={() => onEdit(reminder.id)}
                activeOpacity={0.6}
              >
                <Ionicons name="pencil-outline" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.footer}>
              <View style={styles.leftFooter}>
                <View style={styles.timeTagWrapper}>
                  <Animated.View style={[styles.snoozeUpdatedBadge, snoozeBadgeAnimatedStyle]} pointerEvents="none">
                    <Text style={[styles.snoozeUpdatedText, { color: accentColor }]}>+1h → {timeText}</Text>
                  </Animated.View>
                  <Animated.View style={[styles.timeTag, timeTagAnimatedStyle]}>
                    <Ionicons 
                      name={dueDateText === 'Today' ? "alert-circle" : "notifications-outline"} 
                      size={14} 
                      color={dueDateText === 'Today' ? accentColor : Colors.textPrimary} 
                    />
                    <Text style={[
                      styles.dueText, 
                      dueDateText === 'Today' ? { color: accentColor, fontFamily: Fonts.bold } : null
                    ]}>
                      {dueDateText} • {timeText}
                    </Text>
                  </Animated.View>
                </View>
                <Text style={styles.intervalText}>{intervalText}</Text>
              </View>
              
              <View style={styles.rightFooter}>
                {isDue && onSnooze && (
                  <TouchableOpacity 
                    onPress={() => {
                      impact();
                      onSnooze(reminder.id);
                    }} 
                    style={styles.snoozeBtn}
                    activeOpacity={0.6}
                  >
                    <Ionicons name="time-outline" size={18} color={accentColor} />
                    <Text style={[styles.snoozeText, { color: accentColor }]}>+1h</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity 
                  onPress={() => {
                    impact();
                    onDelete(reminder.id);
                  }} 
                  style={styles.deleteBtn}
                  activeOpacity={0.6}
                >
                  <Ionicons name="trash-outline" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>

            {isDue && (
              <View style={styles.doneContainer}>
                <TouchableOpacity 
                  style={[
                    styles.doneBtn, 
                    { backgroundColor: accentColor },
                    Shadows.glow(accentColor)
                  ]} 
                  onPress={handleComplete}
                  activeOpacity={0.8}
                >
                  <Ionicons name="sparkles" size={18} color="#000" />
                  <Text style={styles.doneText}>Mark Done</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    marginBottom: Spacing.lg,
  },
  deleteBackground: {
    position: 'absolute',
    right: Spacing.xl + Spacing.lg,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    width: 60,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    marginHorizontal: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    overflow: 'hidden',
    ...Shadows.sm,
    marginBottom: 0,
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  emojiContainer: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceRaised,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  emojiText: {
    fontSize: 20,
  },
  info: {
    flex: 1,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontFamily: Fonts.bold,
    marginBottom: 2,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statLine: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontFamily: Fonts.medium,
  },
  statSeparator: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  editBtn: {
    padding: Spacing.xs,
    marginLeft: Spacing.md,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  leftFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  timeTagWrapper: {
    position: 'relative',
  },
  snoozeUpdatedBadge: {
    position: 'absolute',
    top: -16,
    left: 4,
    zIndex: 10,
  },
  snoozeUpdatedText: {
    fontSize: 10,
    fontFamily: Fonts.bold,
  },
  timeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.surfaceRaised,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  dueText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
  intervalText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontFamily: Fonts.regular,
  },
  rightFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  snoozeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceRaised,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  snoozeText: {
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  deleteBtn: {
    padding: 8,
  },
  doneContainer: {
    marginTop: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    alignItems: 'center',
  },
  doneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: Radius.md,
    gap: Spacing.sm,
  },
  doneText: {
    color: '#000',
    fontSize: 15,
    fontFamily: Fonts.bold,
  },
});
