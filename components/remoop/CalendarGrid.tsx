import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  isToday 
} from 'date-fns';
import { Colors, Spacing, Fonts } from '@/constants/theme';
import { Reminder, TodoList } from '@/utils/types';
import { isReminderOccurringOnDate, isTodoOccurringOnDate } from '@/utils/date';
import { isSameDay as isSameDayDateFns } from 'date-fns';
import { useHaptics } from '@/hooks/useHaptics';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, { 
  useAnimatedStyle, 
  useSharedValue, 
  withSpring, 
  runOnJS 
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface CalendarGridProps {
  currentDate: Date;
  reminders: Reminder[];
  todoLists?: TodoList[];
  onDatePress: (date: Date) => void;
  accentColor: string;
  onSwipeNext?: () => void;
  onSwipePrev?: () => void;
}

export const CalendarGrid: React.FC<CalendarGridProps> = ({ 
  currentDate, 
  reminders, 
  todoLists = [],
  onDatePress,
  accentColor,
  onSwipeNext,
  onSwipePrev
}) => {
  const { selection, impact } = useHaptics();
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 0 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });

  const days = eachDayOfInterval({ start: startDate, end: endDate });

  const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const translateX = useSharedValue(0);

  const swipeGesture = Gesture.Pan()
    .onUpdate((event) => {
      translateX.value = event.translationX;
    })
    .onEnd((event) => {
      if (event.translationX < -50 && onSwipeNext) {
        runOnJS(onSwipeNext)();
        runOnJS(impact)('light');
      } else if (event.translationX > 50 && onSwipePrev) {
        runOnJS(onSwipePrev)();
        runOnJS(impact)('light');
      }
      translateX.value = withSpring(0);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const PALETTE = [
    Colors.palette.green,
    Colors.palette.orange,
    Colors.palette.blue,
    Colors.palette.pink,
    Colors.palette.purple,
    Colors.palette.yellow,
    Colors.palette.cyan,
    Colors.palette.red,
  ];

  const getReminderColor = (title: string) => {
    let hash = 0;
    for (let i = 0; i < title.length; i++) {
        hash = title.charCodeAt(i) + ((hash << 5) - hash);
    }
    return PALETTE[Math.abs(hash) % PALETTE.length];
  };

  const getDayMarkers = (date: Date) => {
    const markers: { color: string; isActualDue: boolean; isPredicted: boolean; isTodo?: boolean }[] = [];
    
    for (const r of reminders) {
      const isActualDue = isSameDayDateFns(new Date(r.nextDueDate), date);
      const isPredicted = !isActualDue && isReminderOccurringOnDate(r, date);
      
      if (isActualDue || isPredicted) {
        markers.push({
          color: getReminderColor(r.title),
          isActualDue,
          isPredicted,
          isTodo: false,
        });
      }
    }

    for (const t of todoLists) {
      // For ToDos, we predict dates. If it's completed, we use the next reset date.
      // But `isTodoOccurringOnDate` handles the baseline recurrence.
      // Let's keep it simple: if it occurs on this date, show a dot.
      if (isTodoOccurringOnDate(t, date)) {
        markers.push({
          color: Colors.textSecondary, // Distinct color for ToDos
          isActualDue: false,
          isPredicted: true,
          isTodo: true,
        });
      }
    }
    
    // Limit to 3 dots to prevent overflow
    return markers.slice(0, 3);
  };

  return (
    <GestureDetector gesture={swipeGesture}>
      <Animated.View style={[styles.container, animatedStyle]}>
        <View style={styles.header}>
          {weekDays.map((day, i) => (
            <Text key={i} style={styles.weekDay}>{day}</Text>
          ))}
        </View>
        
        <View style={styles.grid}>
          {days.map((day, i) => {
            const isCurrentMonth = isSameMonth(day, monthStart);
            const markers = getDayMarkers(day);
            const today = isToday(day);

            return (
              <TouchableOpacity 
                key={i} 
                onPress={() => {
                  selection();
                  onDatePress(day);
                }}
                style={styles.dayCell}
              >
                <View style={[
                  styles.dayCircle,
                  today ? { borderWidth: 1.5, borderColor: accentColor } : null
                ]}>
                  <Text style={[
                    styles.dayText,
                    !isCurrentMonth ? styles.disabledText : null,
                    today ? { color: accentColor, fontFamily: Fonts.bold } : null
                  ]}>
                    {format(day, 'd')}
                  </Text>
                  
                  <View style={styles.dotContainer}>
                    {markers.map((marker, idx) => (
                      <View 
                        key={idx} 
                        style={[
                          styles.dot, 
                          { 
                            backgroundColor: marker.color,
                            opacity: marker.isPredicted ? 0.4 : 1,
                            borderStyle: marker.isPredicted ? 'dotted' : 'solid'
                          }
                        ]} 
                      />
                    ))}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.huge,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: Spacing.md,
  },
  weekDay: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontFamily: Fonts.medium,
    width: `${100 / 7}%`,
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  dayCell: {
    width: '14.28%', // Safe percentage to prevent wrapping rounding bugs
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  dayCircle: {
    width: 32,
    height: 38,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 2,
  },
  dayText: {
    fontSize: 14,
    fontFamily: Fonts.medium,
    color: Colors.textPrimary,
  },
  disabledText: {
    color: Colors.textMuted,
  },
  dotContainer: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 2,
    height: 4,
    justifyContent: 'center',
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
