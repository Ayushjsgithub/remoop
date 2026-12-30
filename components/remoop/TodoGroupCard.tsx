import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, Fonts, Shadows } from '@/constants/theme';
import { TodoList, TodoTask } from '@/utils/types';
import { useAccentColor } from '@/context/ThemeColorContext';
import { useHaptics } from '@/hooks/useHaptics';
import { getEmojiForTitle } from '@/utils/emojiUtils';
import { formatInterval, formatDueDate, formatNotificationTime } from '@/utils/date';
import { CarbonFiberBackground } from './Card';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, { 
  FadeIn, 
  FadeOutUp, 
  LinearTransition,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  runOnJS,
  FadeOutLeft
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = -80;

interface TodoGroupCardProps {
  list: TodoList;
  onToggle: (listId: string, taskId: string) => void;
  onDelete: (listId: string) => void;
  onEdit?: (listId: string) => void;
  isUpcoming?: boolean;
  onAllCompleted?: (x: number, y: number) => void;
}

export const TodoGroupCard: React.FC<TodoGroupCardProps> = ({ 
  list, 
  onToggle, 
  onDelete, 
  onEdit, 
  isUpcoming = false,
  onAllCompleted 
}) => {
  const { accentColor } = useAccentColor();
  const { impact, notification } = useHaptics();

  const translateX = useSharedValue(0);

  const completedCount = list.tasks.filter(t => t.completed).length;
  const totalCount = list.tasks.length;
  
  const fillWidth = useSharedValue(0);
  const feedbackOpacity = useSharedValue(0);
  const [displayPercentage, setDisplayPercentage] = useState(0);

  const handleToggle = (taskId: string) => {
    if (isUpcoming) return;
    
    const task = list.tasks.find(t => t.id === taskId);
    const isMarkingDone = task && !task.completed;
    
    impact('light');
    onToggle(list.id, taskId);

    if (isMarkingDone) {
      const newCompletedCount = completedCount + 1;
      const newRatio = newCompletedCount / totalCount;
      setDisplayPercentage(Math.round(newRatio * 100));

      fillWidth.value = 0;
      feedbackOpacity.value = withTiming(1, { duration: 200 });
      fillWidth.value = withTiming(newRatio, { duration: 1000 }, (finished) => {
        if (finished) {
          feedbackOpacity.value = withDelay(1000, withTiming(0, { duration: 500 }));
        }
      });
    }

    const updatedTasks = list.tasks.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t);
    if (updatedTasks.every(t => t.completed)) {
      notification('success');
      onAllCompleted?.(200, 400);
    }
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
            runOnJS(onDelete)(list.id);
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

  const fillStyle = useAnimatedStyle(() => ({
    width: `${fillWidth.value * 100}%`,
    opacity: feedbackOpacity.value * 0.85,
    backgroundColor: accentColor,
  }));

  const percentageStyle = useAnimatedStyle(() => ({
    opacity: feedbackOpacity.value,
    transform: [{ scale: withSpring(feedbackOpacity.value ? 1 : 0.7) }]
  }));

  const isResetToday = list.resetAt && 
    new Date(list.resetAt).setHours(0,0,0,0) === new Date().setHours(0,0,0,0);

  const emoji = list.customEmoji || getEmojiForTitle(list.title);
  const displayedTasks = (isUpcoming && list.tasks.length > 5) ? list.tasks.slice(0, 5) : list.tasks;
  const hiddenTasksCount = list.tasks.length - 5;

  let nextDate = 0;
  let dueDateText = '';
  let timeText = '';
  if (list.intervalDays > 0 && list.lastCompletedDate) {
    const completedDay = new Date(list.lastCompletedDate).setHours(0, 0, 0, 0);
    nextDate = completedDay + (list.intervalDays * 24 * 60 * 60 * 1000);
    dueDateText = formatDueDate(nextDate);
    timeText = formatNotificationTime(list.lastCompletedDate);
  } else if (list.createdAt) {
    timeText = formatNotificationTime(list.createdAt);
  }

  const isAllCompletedVisually = totalCount > 0 && completedCount === totalCount;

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
          style={[styles.card, isAllCompletedVisually && !isUpcoming && { borderColor: accentColor }, animatedStyle]}
        >
          <CarbonFiberBackground />
          
          <Animated.View style={[styles.fillLayer, fillStyle]} pointerEvents="none" />

          <Animated.View style={[styles.percentageOverlay, percentageStyle]} pointerEvents="none">
            <Text style={[styles.percentageText, { color: accentColor }]}>{displayPercentage}%</Text>
          </Animated.View>

          <View style={styles.content}>
            <View style={styles.header}>
              <View style={styles.emojiContainer}>
                <Text style={styles.emojiText}>{emoji}</Text>
              </View>
              
              <View style={styles.info}>
                <View style={styles.titleRow}>
                  <Text style={[styles.title, (isAllCompletedVisually && !isUpcoming) && styles.titleCompleted]}>
                    {list.title}
                  </Text>
                  {(!isAllCompletedVisually && isResetToday) && (
                    <View style={[styles.freshBadge, { backgroundColor: accentColor + '20' }]}>
                      <Text style={[styles.freshText, { color: accentColor }]}>NEW DAY</Text>
                    </View>
                  )}
                </View>
                {(list.intervalDays !== undefined && list.intervalDays > 0) && (
                  <View style={styles.statsRow}>
                    <Ionicons name="repeat" size={10} color={accentColor} />
                    <Text style={styles.statLine}>{formatInterval(list.intervalDays)} Checklist</Text>
                  </View>
                )}
              </View>
              
              <View style={styles.actionButtons}>
                {onEdit && (
                  <TouchableOpacity onPress={() => onEdit(list.id)} style={styles.actionBtn}>
                    <Ionicons name="pencil-outline" size={18} color={Colors.textMuted} />
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => onDelete(list.id)} style={styles.actionBtn}>
                  <Ionicons name="trash-outline" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.tasksContainer}>
              {displayedTasks.map(task => (
                <TouchableOpacity 
                  key={task.id}
                  style={styles.taskRow}
                  activeOpacity={isUpcoming ? 1 : 0.7}
                  onPress={() => !isUpcoming && handleToggle(task.id)}
                >
                  {!isUpcoming ? (
                    <View style={[styles.checkbox, task.completed && { backgroundColor: accentColor, borderColor: accentColor }]}>
                      {task.completed && <Ionicons name="checkmark" size={12} color="#000" />}
                    </View>
                  ) : (
                    <View style={styles.bulletContainer}>
                      <Ionicons name="ellipse" size={6} color={Colors.textSecondary} />
                    </View>
                  )}
                  <Text style={[styles.taskText, (!isUpcoming && task.completed) && styles.taskTextCompleted]}>
                    {task.text}
                  </Text>
                </TouchableOpacity>
              ))}
              {(isUpcoming && hiddenTasksCount > 0) && (
                <Text style={styles.moreTasksText}>+{hiddenTasksCount} more tasks</Text>
              )}
            </View>

            {(nextDate > 0 || timeText) && (
              <View style={styles.footer}>
                <View style={styles.leftFooter}>
                  <View style={styles.timeTag}>
                    <Ionicons 
                      name={dueDateText === 'Today' ? "alert-circle" : "time-outline"} 
                      size={14} 
                      color={dueDateText === 'Today' ? accentColor : Colors.textPrimary} 
                    />
                    <Text style={[styles.dueText, dueDateText === 'Today' ? { color: accentColor, fontFamily: Fonts.bold } : null]}>
                      {nextDate > 0 ? `${dueDateText} • ${timeText}` : timeText}
                    </Text>
                  </View>
                </View>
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
    overflow: 'hidden',
    ...Shadows.sm,
    marginBottom: 0,
  },
  fillLayer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    zIndex: 0,
  },
  percentageOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  percentageText: {
    fontSize: 72,
    fontFamily: Fonts.extraBold,
    opacity: 0.35,
  },
  content: {
    padding: Spacing.lg,
    zIndex: 2,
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontFamily: Fonts.bold,
    marginBottom: 2,
    paddingRight: Spacing.sm,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: Colors.textMuted,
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
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginLeft: Spacing.md,
  },
  actionBtn: {
    padding: Spacing.xs,
  },
  tasksContainer: {
    gap: Spacing.sm,
    paddingLeft: Spacing.xs,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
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
  bulletContainer: {
    width: 22,
    height: 22,
    marginRight: Spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  taskText: {
    fontSize: 15,
    fontFamily: Fonts.medium,
    color: Colors.textPrimary,
    flex: 1,
  },
  taskTextCompleted: {
    color: Colors.textMuted,
    textDecorationLine: 'line-through',
  },
  moreTasksText: {
    color: Colors.textMuted,
    fontSize: 12,
    fontFamily: Fonts.medium,
    marginLeft: 34,
    marginTop: Spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.lg,
  },
  leftFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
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
});
