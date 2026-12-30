import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, 
  View, 
  KeyboardAvoidingView, 
  Platform,
  Alert,
  Text,
  TouchableOpacity,
  TextInput,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Keyboard,
  Modal
} from 'react-native';
import { ScrollView as GHScrollView } from 'react-native-gesture-handler';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Crypto from 'expo-crypto';
import { format, addMonths, subMonths, isToday } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { useHaptics } from '@/hooks/useHaptics';
import { Colors, Spacing, Fonts, Radius } from '@/constants/theme';
import { loadReminders, addReminder, updateReminderInStorage, addToDoList, loadToDoLists, updateToDoList } from '@/utils/storage';
import { scheduleBatchNotifications, cancelBatchNotifications } from '@/utils/notifications';
import { Input } from '@/components/remoop/Input';
import { Button } from '@/components/remoop/Button';
import { IntervalChips } from '@/components/remoop/IntervalChips';
import { CalendarGrid } from '@/components/remoop/CalendarGrid';
import { TimeSlotChips, TimeSlot } from '@/components/remoop/TimeSlotChips';
import { useAccentColor } from '@/context/ThemeColorContext';
import { setTimeOfDay } from '@/utils/date';
import { useToast } from './_layout';

const ITEM_HEIGHT = 50;
const VISIBLE_ITEMS = 3;

const ScrollPicker = ({ 
  data, 
  selectedValue, 
  onValueChange, 
  label,
  isZoomed,
  onToggleZoom,
  accentColor,
  onWrap,
}: { 
  data: string[], 
  selectedValue: string, 
  onValueChange: (val: string) => void,
  label: string,
  isZoomed: boolean,
  onToggleZoom: () => void,
  accentColor: string,
  onWrap?: (direction: 'next' | 'prev') => void,
}) => {
  const { impact } = useHaptics();
  const scrollViewRef = useRef<GHScrollView>(null);
  const [isEditingText, setIsEditingText] = useState(false);
  const [draftText, setDraftText] = useState(selectedValue);
  const scale = useSharedValue(1);
  const displayData = onWrap ? [data[data.length - 1], ...data, data[0]] : data;
  const indexOffset = onWrap ? 1 : 0;

  useEffect(() => {
    scale.value = withSpring(isZoomed ? 1.1 : 1, { damping: 14, stiffness: 180 });
  }, [isZoomed]);

  useEffect(() => {
    if (!isEditingText) {
      setDraftText(selectedValue);
    }
  }, [selectedValue, isEditingText]);

  const animatedWrapperStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = event.nativeEvent.contentOffset.y;
    const rawIndex = Math.round(y / ITEM_HEIGHT);

    if (onWrap) {
      if (rawIndex === 0) {
        onWrap('prev');
        scrollViewRef.current?.scrollTo({ y: data.length * ITEM_HEIGHT, animated: false });
        impact('medium');
        return;
      }
      if (rawIndex === data.length + 1) {
        onWrap('next');
        scrollViewRef.current?.scrollTo({ y: ITEM_HEIGHT, animated: false });
        impact('medium');
        return;
      }
    }

    const dataIndex = rawIndex - indexOffset;
    const newValue = data[dataIndex];
    if (newValue !== undefined && newValue !== selectedValue) {
      onValueChange(newValue);
      impact('light');
    }
  };

  useEffect(() => {
    const index = data.indexOf(selectedValue);
    if (index !== -1) {
      const timer = setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: (index + indexOffset) * ITEM_HEIGHT, animated: false });
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [data.length, selectedValue]);

  const scrollToValue = (val: string, animated = true) => {
    const index = data.indexOf(val);
    if (index !== -1) {
      scrollViewRef.current?.scrollTo({ y: (index + indexOffset) * ITEM_HEIGHT, animated });
    }
  };

  const commitDraftText = () => {
    const parsed = parseInt(draftText, 10);
    const maxVal = data.length - 1;
    if (!isNaN(parsed)) {
      const clamped = Math.max(0, Math.min(maxVal, parsed));
      const formatted = clamped.toString().padStart(2, '0');
      onValueChange(formatted);
      setTimeout(() => scrollToValue(formatted, true), 50);
      impact('light');
    }
    setIsEditingText(false);
  };

  return (
    <View style={styles.pickerColumn}>
      <TouchableOpacity onPress={onToggleZoom} activeOpacity={0.7}>
        <Text style={[styles.timeInputLabel, isZoomed && { color: accentColor }]}>{label}</Text>
      </TouchableOpacity>
      <Animated.View
        style={[
          styles.pickerWrapper,
          animatedWrapperStyle,
          isZoomed && { borderColor: accentColor, zIndex: 10 },
        ]}
      >
        {isEditingText ? (
          <View style={styles.pickerEditContainer}>
            <TextInput
              style={[styles.pickerEditInput, { color: Colors.textPrimary }]}
              value={draftText}
              onChangeText={(text) => setDraftText(text.replace(/[^0-9]/g, '').slice(0, 2))}
              keyboardType="number-pad"
              autoFocus
              maxLength={2}
              onBlur={commitDraftText}
              onSubmitEditing={commitDraftText}
              selectionColor={Colors.textPrimary}
              underlineColorAndroid="transparent"
            />
            <Text style={styles.pickerEditHint}>Enter {label}</Text>
          </View>
        ) : (
          <>
            <View style={[styles.selectionIndicator, isZoomed && { backgroundColor: accentColor + '18' }]} pointerEvents="none" />
            <GHScrollView
              ref={scrollViewRef}
              showsVerticalScrollIndicator={false}
              snapToInterval={ITEM_HEIGHT}
              onMomentumScrollEnd={onMomentumScrollEnd}
              decelerationRate="fast"
              scrollEventThrottle={16}
              nestedScrollEnabled={true}
              contentContainerStyle={{ paddingVertical: ITEM_HEIGHT }}
            >
              {displayData.map((item, index) => {
                const isActive = item === selectedValue && index >= indexOffset && index < indexOffset + data.length;
                return (
                  <TouchableOpacity
                    key={index}
                    style={styles.pickerItem}
                    activeOpacity={0.7}
                    onPress={() => {
                      if (isActive) {
                        if (!isZoomed) {
                          onToggleZoom();
                        } else {
                          setDraftText(selectedValue);
                          setIsEditingText(true);
                        }
                        impact('light');
                      } else {
                        if (!isZoomed) onToggleZoom();
                        onValueChange(item);
                        scrollToValue(item, true);
                        impact('light');
                      }
                    }}
                  >
                    <Text style={[
                      styles.pickerItemText,
                      isActive && styles.pickerItemTextActive,
                      isActive && isZoomed && { color: accentColor },
                    ]}>
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </GHScrollView>
          </>
        )}
      </Animated.View>
    </View>
  );
};

export default function AddEditScreen() {
  const router = useRouter();
  const { accentColor } = useAccentColor();
  const { notification } = useHaptics();
  const { showToast } = useToast();
  const { reminderId, toDoId, initialDate } = useLocalSearchParams<{ reminderId?: string; toDoId?: string; initialDate?: string }>();
  const isEditingReminder = !!reminderId;
  const isEditingToDo = !!toDoId;
  const isEditing = isEditingReminder || isEditingToDo;

  const [title, setTitle] = useState('');
  const [customEmoji, setCustomEmoji] = useState('');
  const [intervalDays, setIntervalDays] = useState(1);
  const [customInterval, setCustomInterval] = useState('');
  const [mode, setMode] = useState<'reminder' | 'task'>('reminder');
  const [taskTexts, setTaskTexts] = useState<string[]>([]);
  const [currentTaskInput, setCurrentTaskInput] = useState('');
  
  // Date Picker State
  const defaultDate = initialDate ? new Date(initialDate) : new Date();
  const [startDate, setStartDate] = useState<Date>(defaultDate);
  const [calendarCurrentDate, setCalendarCurrentDate] = useState<Date>(defaultDate);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [customTime, setCustomTime] = useState({ hours: 0, minutes: 0 });
  const [isTimePickerZoomed, setIsTimePickerZoomed] = useState(false);
  const [ringMode, setRingMode] = useState<'default' | 'pulse' | 'long'>('default');
  
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<TimeSlot | null>(null);

  useEffect(() => {
    const loadReminderData = async () => {
      if (isEditingReminder && reminderId) {
        const reminders = await loadReminders();
        const reminder = reminders.find(r => r.id === reminderId);
        if (reminder) {
          setTitle(reminder.title);
          setCustomEmoji(reminder.customEmoji || '');
          setIntervalDays(reminder.intervalDays);
          if (![0, 1, 2, 7, 30].includes(reminder.intervalDays)) {
            setCustomInterval(reminder.intervalDays.toString());
            setIntervalDays(-1);
          }
          const sDate = new Date(reminder.startDate || reminder.nextDueDate);
          setStartDate(sDate);
          setCustomTime({ hours: sDate.getHours(), minutes: sDate.getMinutes() });
          setMode('reminder');
          setSelectedTimeSlot('custom'); // Assume custom if editing and has time
          setRingMode(reminder.ringMode || 'default');
        }
      } else if (isEditingToDo && toDoId) {
        const toDos = await loadToDoLists();
        const toDo = toDos.find(t => t.id === toDoId);
        if (toDo) {
          setTitle(toDo.title);
          setCustomEmoji(toDo.customEmoji || '');
          setIntervalDays(toDo.intervalDays);
          if (![0, 1, 2, 7, 30].includes(toDo.intervalDays)) {
            setCustomInterval(toDo.intervalDays.toString());
            setIntervalDays(-1);
          }
          setTaskTexts(toDo.tasks.map(t => t.text));
          setMode('task');
        }
      }
    };

    if (isEditing) {
      loadReminderData();
    }
  }, [isEditing, reminderId, toDoId]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!title.trim()) newErrors.title = 'Title is required';
    
    const finalInterval = intervalDays === -1 ? parseInt(customInterval) : intervalDays;
    if (isNaN(finalInterval) || (finalInterval < 0)) {
      newErrors.interval = 'Interval must be valid (0 for Once)';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextMonth = () => setCalendarCurrentDate(addMonths(calendarCurrentDate, 1));
  const prevMonth = () => setCalendarCurrentDate(subMonths(calendarCurrentDate, 1));

  const handleDatePress = (date: Date) => {
    let newDate = new Date(date);
    
    // Preserve existing time if set by slot or custom
    if (selectedTimeSlot && selectedTimeSlot !== 'custom') {
      const hoursMap: Record<string, number> = { morning: 8, noon: 12, evening: 18, night: 22 };
      newDate.setHours(hoursMap[selectedTimeSlot], 0, 0, 0);
    } else if (selectedTimeSlot === 'custom') {
      newDate.setHours(customTime.hours, customTime.minutes, 0, 0);
    } else {
      // Default to current time's HH:mm if picking from calendar
      const now = new Date();
      newDate.setHours(now.getHours(), now.getMinutes(), 0, 0);
    }
    
    setStartDate(newDate);
    setShowDatePicker(false);
  };

  const handleTimeSlotSelect = (slot: TimeSlot) => {
    setSelectedTimeSlot(slot);
    const hoursMap: Record<string, number> = { morning: 8, noon: 12, evening: 18, night: 22 };
    
    if (slot !== 'custom') {
      const newTimestamp = setTimeOfDay(startDate, hoursMap[slot]);
      const newDate = new Date(newTimestamp);
      setStartDate(newDate);
      setCustomTime({ hours: newDate.getHours(), minutes: newDate.getMinutes() });
      setShowTimePicker(false);
    } else {
      setShowTimePicker(true);
      // Keep current start date's time for custom
      setCustomTime({ hours: startDate.getHours(), minutes: startDate.getMinutes() });
    }
  };

  const hoursData = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
  const minutesData = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'));

  const handleCustomTimeChangeScroll = (type: 'hours' | 'minutes', value: string) => {
    const num = parseInt(value);
    const newTime = { ...customTime, [type]: num };
    setCustomTime(newTime);
    
    const newDate = new Date(startDate);
    newDate.setHours(newTime.hours, newTime.minutes, 0, 0);
    setStartDate(newDate);
  };

  const handleMinuteWrap = (direction: 'next' | 'prev') => {
    const nextHour = direction === 'next'
      ? (customTime.hours + 1) % 24
      : (customTime.hours + 23) % 24;
    const nextMinute = direction === 'next' ? 0 : 59;
    const newTime = { hours: nextHour, minutes: nextMinute };
    setCustomTime(newTime);
    const newDate = new Date(startDate);
    newDate.setHours(newTime.hours, newTime.minutes, 0, 0);
    setStartDate(newDate);
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    
    setLoading(true);
    try {
      const finalInterval = intervalDays === -1 ? parseInt(customInterval) : intervalDays;

      if (mode === 'task') {
        const finalTasks = currentTaskInput.trim() ? [...taskTexts, currentTaskInput.trim()] : taskTexts;
        if (isEditingToDo && toDoId) {
          await updateToDoList(toDoId, title, finalTasks, finalInterval, customEmoji);
          showToast('ToDo List updated');
        } else {
          await addToDoList(title, finalTasks, finalInterval, customEmoji);
          showToast('ToDo List created');
        }
        notification();
        router.back();
        return;
      }


      if (isEditing) {
        const reminders = await loadReminders();
        const oldReminder = reminders.find(r => r.id === reminderId);
        if (oldReminder) {
          await cancelBatchNotifications(oldReminder.notificationIds);
        }
      }

      const startTimestamp = startDate.getTime();
      const newId = isEditing ? reminderId! : Crypto.randomUUID();

      const overrideRingMode = ringMode === 'default' ? undefined : ringMode;

      let { notificationIds, nextDueDate } = await scheduleBatchNotifications(
        newId,
        title, 
        finalInterval,
        startTimestamp,
        customEmoji,
        overrideRingMode
      );

      // "Skip Past" Logic: If it's a new recurring task and nextDueDate is strictly before today,
      // skip ahead until we find the first occurrence that is either TODAY or in the future.
      if (!isEditing && finalInterval > 0 && nextDueDate < Date.now() && !isToday(new Date(nextDueDate))) {
        let futureNextDue = nextDueDate;
        const intervalMs = finalInterval * 24 * 60 * 60 * 1000;
        
        // Skip while it's in the past AND not today
        while (futureNextDue < Date.now() && !isToday(new Date(futureNextDue))) {
          futureNextDue += intervalMs;
        }

        // Cancel the original batch before replacing it to prevent a leak
        await cancelBatchNotifications(notificationIds);

        const rescheduled = await scheduleBatchNotifications(
          newId,
          title,
          finalInterval,
          futureNextDue,
          customEmoji,
          overrideRingMode
        );
        notificationIds = rescheduled.notificationIds;
        nextDueDate = rescheduled.nextDueDate;
      }


      if (isEditing) {
        await updateReminderInStorage(newId, {
          title,
          intervalDays: finalInterval,
          notificationIds,
          nextDueDate,
          startDate: startTimestamp,
          customEmoji,
          ringMode: overrideRingMode,
        });
      } else {
        const newReminder = {
          id: newId,
          title,
          intervalDays: finalInterval,
          notificationIds,
          nextDueDate,
          startDate: startTimestamp,
          createdAt: Date.now(),
          customEmoji,
          ringMode: overrideRingMode,
        };
        await addReminder(newReminder);
      }

      notification();
      showToast(isEditing ? 'Reminder updated' : 'Reminder created');
      router.back();
    } catch (e) {
      console.error('Failed to save reminder:', e);
      Alert.alert('Error', 'Failed to save reminder. Please check console for details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={styles.container}
    >
      <GHScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={!isTimePickerZoomed}
      >
        {!isEditing && (
          <View style={styles.segmentedControl}>
            <TouchableOpacity 
              style={[styles.segmentBtn, mode === 'reminder' && { backgroundColor: accentColor }]}
              onPress={() => setMode('reminder')}
            >
              <Text style={[styles.segmentText, mode === 'reminder' && { color: '#000' }]}>Reminder</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.segmentBtn, mode === 'task' && { backgroundColor: accentColor }]}
              onPress={() => setMode('task')}
            >
              <Text style={[styles.segmentText, mode === 'task' && { color: '#000' }]}>ToDo</Text>
            </TouchableOpacity>
          </View>
        )}

        <Input
          label={mode === 'reminder' ? "What to remind?" : "What to do?"}
          placeholder={mode === 'reminder' ? "e.g. Buy groceries" : "e.g. Read a book"}
          value={title}
          onChangeText={setTitle}
          error={errors.title}
          autoFocus={!isEditing}
        />

        <Input
          label="Custom Emoji (Optional)"
          placeholder="e.g. 🐶"
          value={customEmoji}
          onChangeText={setCustomEmoji}
          maxLength={2}
        />

        {mode === 'task' && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Tasks</Text>
            {taskTexts.map((task, index) => (
              <View key={index} style={styles.taskItem}>
                <Ionicons name="ellipse-outline" size={20} color={Colors.textMuted} />
                <Text style={styles.taskItemText}>{task}</Text>
                <TouchableOpacity onPress={() => {
                  setTaskTexts(prev => prev.filter((_, i) => i !== index));
                  notification();
                }}>
                  <Ionicons name="close-circle" size={20} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
            ))}
            
            <View style={styles.addTaskInputContainer}>
              <TextInput
                style={styles.addTaskInput}
                placeholder="Add a task..."
                placeholderTextColor={Colors.textMuted}
                value={currentTaskInput}
                onChangeText={setCurrentTaskInput}
                onSubmitEditing={() => {
                  if (currentTaskInput.trim()) {
                    setTaskTexts([...taskTexts, currentTaskInput.trim()]);
                    setCurrentTaskInput('');
                  }
                }}
                returnKeyType="done"
                selectionColor={accentColor}
              />
              <TouchableOpacity 
                style={[styles.addTaskBtn, { backgroundColor: accentColor }]}
                onPress={() => {
                  if (currentTaskInput.trim()) {
                    setTaskTexts([...taskTexts, currentTaskInput.trim()]);
                    setCurrentTaskInput('');
                  }
                }}
              >
                <Ionicons name="add" size={20} color="#000" />
              </TouchableOpacity>
            </View>


          </View>
        )}

        {mode === 'reminder' && (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Start Date</Text>
              <TouchableOpacity 
                style={[styles.datePickerBtn, showDatePicker && styles.datePickerBtnExpanded]}
                onPress={() => {
                  Keyboard.dismiss();
                  setShowDatePicker(!showDatePicker);
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.datePickerText}>
                  {format(startDate, 'MMMM d, yyyy')}
                </Text>
                <Ionicons name={showDatePicker ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
              
              {showDatePicker && (
                <View style={styles.calendarContainer}>
                  <View style={styles.monthSelector}>
                    <TouchableOpacity onPress={prevMonth} style={styles.monthArrow}>
                      <Ionicons name="chevron-back" size={20} color={Colors.textSecondary} />
                    </TouchableOpacity>
                    <Text style={styles.monthText}>{format(calendarCurrentDate, 'MMMM yyyy')}</Text>
                    <TouchableOpacity onPress={nextMonth} style={styles.monthArrow}>
                      <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                  
                  <CalendarGrid 
                    currentDate={calendarCurrentDate}
                    reminders={[]}
                    onDatePress={handleDatePress}
                    accentColor={accentColor}
                    onSwipeNext={nextMonth}
                    onSwipePrev={prevMonth}
                  />
                </View>
              )}
            </View>

            <TimeSlotChips 
              selectedValue={selectedTimeSlot}
              onSelect={(val) => {
                Keyboard.dismiss();
                handleTimeSlotSelect(val);
              }}
            />

            {selectedTimeSlot === 'custom' && (
              <View style={[styles.section, styles.customTimeContainer]}>
                <View style={styles.customTimeHeader}>
                  <Text style={[styles.sectionLabel, { marginBottom: 0 }]}>Set Custom Time</Text>
                  <Text style={styles.customTimeHint}>Tap to zoom & edit</Text>
                </View>
                <View style={styles.timePreviewBtn}>
                  <View style={styles.inlineTimeInputs}>
                    <TextInput
                      style={[styles.inlineTimeInput, { color: accentColor }]}
                      value={customTime.hours.toString().padStart(2, '0')}
                      keyboardType="number-pad"
                      maxLength={2}
                      underlineColorAndroid="transparent"
                      selectionColor={Colors.textPrimary}
                      onChangeText={(text) => {
                        const clean = text.replace(/[^0-9]/g, '');
                        const num = clean === '' ? 0 : Math.min(23, parseInt(clean, 10));
                        handleCustomTimeChangeScroll('hours', num.toString().padStart(2, '0'));
                      }}
                    />
                    <Text style={[styles.inlineTimeColon, { color: accentColor }]}>:</Text>
                    <TextInput
                      style={[styles.inlineTimeInput, { color: accentColor }]}
                      value={customTime.minutes.toString().padStart(2, '0')}
                      keyboardType="number-pad"
                      maxLength={2}
                      underlineColorAndroid="transparent"
                      selectionColor={Colors.textPrimary}
                      onChangeText={(text) => {
                        const clean = text.replace(/[^0-9]/g, '');
                        const num = clean === '' ? 0 : Math.min(59, parseInt(clean, 10));
                        handleCustomTimeChangeScroll('minutes', num.toString().padStart(2, '0'));
                      }}
                    />
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => {
                      Keyboard.dismiss();
                      setIsTimePickerZoomed(true);
                    }}
                    style={styles.expandIconBtn}
                  >
                    <Ionicons name="expand-outline" size={20} color={Colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <Modal
              visible={isTimePickerZoomed}
              transparent
              animationType="fade"
              onRequestClose={() => setIsTimePickerZoomed(false)}
            >
              <View style={styles.timeModalOverlay}>
                <View style={[styles.timeModalCard, { borderColor: accentColor }]}>
                  <View style={styles.customTimeHeader}>
                    <Text style={[styles.sectionLabel, { marginBottom: 0 }]}>Set Custom Time</Text>
                    <TouchableOpacity
                      onPress={() => setIsTimePickerZoomed(false)}
                      style={[styles.zoomDoneBtn, { backgroundColor: accentColor + '22', borderColor: accentColor }]}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.zoomDoneText, { color: accentColor }]}>Done</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.timeInputRow}>
                    <ScrollPicker 
                      label="HH"
                      data={hoursData}
                      selectedValue={customTime.hours.toString().padStart(2, '0')}
                      onValueChange={(v) => handleCustomTimeChangeScroll('hours', v)}
                      isZoomed={true}
                      onToggleZoom={() => setIsTimePickerZoomed(false)}
                      accentColor={accentColor}
                    />
                    <Text style={styles.timeSeparator}>:</Text>
                    <ScrollPicker 
                      label="MM"
                      data={minutesData}
                      selectedValue={customTime.minutes.toString().padStart(2, '0')}
                      onValueChange={(v) => handleCustomTimeChangeScroll('minutes', v)}
                      isZoomed={true}
                      onToggleZoom={() => setIsTimePickerZoomed(false)}
                      accentColor={accentColor}
                      onWrap={handleMinuteWrap}
                    />
                  </View>
                </View>
              </View>
            </Modal>
          </>
        )}

        <IntervalChips 
          selectedValue={intervalDays} 
          onSelect={(val) => {
            Keyboard.dismiss();
            setIntervalDays(val);
          }} 
        />

        {intervalDays === -1 && (
          <Input
            label="Custom Interval (days)"
            placeholder="e.g. 28"
            keyboardType="number-pad"
            value={customInterval}
            onChangeText={setCustomInterval}
            error={errors.interval}
          />
        )}

        {mode === 'reminder' && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Alert Mode</Text>
            <View style={styles.ringModeRow}>
              {(
                [
                  { key: 'default', label: 'Default', icon: 'notifications-outline' },
                  { key: 'pulse', label: 'Pulse', icon: 'pulse-outline' },
                  { key: 'long', label: 'Long', icon: 'alarm-outline' },
                ] as const
              ).map((opt) => {
                const active = ringMode === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    activeOpacity={0.8}
                    onPress={() => {
                      Keyboard.dismiss();
                      setRingMode(opt.key);
                    }}
                    style={[
                      styles.ringModeChip,
                      active && { borderColor: accentColor, backgroundColor: accentColor + '22' },
                    ]}
                  >
                    <Ionicons
                      name={opt.icon}
                      size={14}
                      color={active ? accentColor : Colors.textSecondary}
                    />
                    <Text style={[styles.ringModeChipText, active && { color: accentColor }]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        <Button 
          title={mode === 'task' ? 'Create ToDo' : (isEditing ? 'Update Reminder' : 'Create Reminder')} 
          onPress={handleSubmit} 
          loading={loading}
          style={styles.submitBtn}
        />
        
        <Button 
          title="Cancel" 
          onPress={() => router.back()} 
          variant="secondary"
          style={styles.cancelBtn}
        />
      </GHScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: Spacing.xl,
    paddingTop: Spacing.huge,
    paddingBottom: 100,
  },
  submitBtn: {
    marginTop: Spacing.massive,
  },
  cancelBtn: {
    marginTop: Spacing.md,
    borderWidth: 0,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionLabel: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontFamily: Fonts.medium,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  datePickerBtn: {
    height: 56,
    backgroundColor: Colors.surfaceRaised,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  datePickerBtnExpanded: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  datePickerText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontFamily: Fonts.medium,
  },
  calendarContainer: {
    backgroundColor: Colors.surfaceRaised,
    borderBottomLeftRadius: Radius.lg,
    borderBottomRightRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderTopWidth: 0,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
  monthSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
  },
  monthText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontFamily: Fonts.bold,
  },
  monthArrow: {
    padding: Spacing.xs,
  },
  segmentedControl: {
    flexDirection: 'row',
    width: '100%',
    height: 56,
    backgroundColor: Colors.surfaceRaised,
    borderRadius: Radius.pill,
    padding: 4,
    marginBottom: Spacing.xl,
  },
  segmentBtn: {
    flex: 1,
    height: '100%',
    borderRadius: Radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  toggleCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.textMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceRaised,
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginBottom: Spacing.sm,
  },
  taskItemText: {
    flex: 1,
    color: Colors.textPrimary,
    fontFamily: Fonts.medium,
    fontSize: 15,
    marginLeft: Spacing.sm,
  },
  addTaskInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceRaised,
    borderRadius: Radius.lg,
    paddingLeft: Spacing.lg,
    paddingRight: Spacing.md,
    height: 56,
    width: '100%',
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  addTaskInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontFamily: Fonts.medium,
    fontSize: 15,
    height: '100%',
  },
  addTaskBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customTimeContainer: {
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  customTimeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  customTimeHint: {
    fontSize: 11,
    fontFamily: Fonts.medium,
    color: Colors.textMuted,
  },
  timePreviewBtn: {
    marginTop: Spacing.md,
    height: 56,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceRaised,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timePreviewText: {
    fontSize: 24,
    fontFamily: Fonts.extraBold,
    letterSpacing: 1,
  },
  inlineTimeInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inlineTimeInput: {
    fontSize: 24,
    fontFamily: Fonts.extraBold,
    textAlign: 'center',
    minWidth: 44,
    paddingVertical: 4,
    backgroundColor: 'transparent',
  },
  inlineTimeColon: {
    fontSize: 24,
    fontFamily: Fonts.extraBold,
  },
  expandIconBtn: {
    padding: Spacing.sm,
  },
  timeModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  timeModalCard: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    padding: Spacing.xl,
  },
  zoomDoneBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  zoomDoneText: {
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  ringModeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  ringModeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceRaised,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  ringModeChipText: {
    fontSize: 12,
    fontFamily: Fonts.bold,
    color: Colors.textSecondary,
  },
  pickerEditContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.sm,
  },
  pickerEditInput: {
    fontSize: 32,
    fontFamily: Fonts.extraBold,
    textAlign: 'center',
    width: '100%',
    paddingVertical: Spacing.xs,
  },
  pickerEditHint: {
    fontSize: 10,
    fontFamily: Fonts.medium,
    color: Colors.textMuted,
    marginTop: 2,
  },
  timeInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xl,
    marginTop: Spacing.md,
  },
  pickerColumn: {
    alignItems: 'center',
    gap: 8,
  },
  pickerWrapper: {
    height: ITEM_HEIGHT * VISIBLE_ITEMS,
    width: 80,
    backgroundColor: Colors.surfaceRaised,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  selectionIndicator: {
    position: 'absolute',
    top: ITEM_HEIGHT,
    left: 8,
    right: 8,
    height: ITEM_HEIGHT,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: Radius.sm,
    zIndex: 1,
  },
  pickerItem: {
    height: ITEM_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerItemText: {
    fontSize: 20,
    fontFamily: Fonts.bold,
    color: Colors.textMuted,
  },
  pickerItemTextActive: {
    color: Colors.textPrimary,
    fontSize: 26,
    fontFamily: Fonts.extraBold,
  },
  timeInputLabel: {
    fontSize: 10,
    fontFamily: Fonts.bold,
    color: Colors.textMuted,
  },
  timeSeparator: {
    fontSize: 32,
    fontFamily: Fonts.extraBold,
    color: Colors.textMuted,
    marginTop: 20,
  },
});
