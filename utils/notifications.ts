import * as Notifications from 'expo-notifications';
import { SchedulableTriggerInputTypes } from 'expo-notifications';
import { Platform } from 'react-native';
import { addDays, isPast } from 'date-fns';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Reminder } from './types';
import { getEmojiForTitle } from './emojiUtils';
import { loadProfile } from './profileStorage';
import { loadReminders } from './storage';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export const MARK_DONE_CATEGORY = 'MARK_DONE_CATEGORY';
export const MARK_DONE_ACTION = 'MARK_DONE_ACTION';
export const SNOOZE_1H_ACTION = 'SNOOZE_1H_ACTION';

// Configure global notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const requestPermissions = async () => {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus === 'granted' && Platform.OS === 'android') {
    // Legacy support
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Remoop Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FFFFFF',
    });

    // Standard Alerts
    await Notifications.setNotificationChannelAsync('reminders-standard-v3', {
      name: 'Remoop Standard Alerts',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FFFFFF',
      sound: 'default',
    });

    // Pulse Alerts (short rhythmic buzz)
    await Notifications.setNotificationChannelAsync('reminders-pulse-v3', {
      name: 'Remoop Pulse Alerts',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 150, 100, 150, 100, 150],
      lightColor: '#FFFFFF',
      sound: 'default',
    });

    // Strong Rings (Long Loud Alarm)
    await Notifications.setNotificationChannelAsync('reminders-strong-v3', {
      name: 'Remoop Long Alarm (Loud)',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 1000, 300, 1000, 300, 1000, 300, 1000],
      lightColor: '#FFFFFF',
      sound: 'default',
      audioAttributes: {
        usage: Notifications.AndroidAudioUsage.ALARM,
        contentType: Notifications.AndroidAudioContentType.SONIFICATION,
      },
    });

    // Feedback (Silent background action confirmations)
    await Notifications.setNotificationChannelAsync('reminders-feedback', {
      name: 'Remoop Action Feedback',
      importance: Notifications.AndroidImportance.LOW,
      vibrationPattern: [0, 100],
      lightColor: '#FFFFFF',
      sound: null, // Silent
    });
  }

  // Register notification categories
  await Notifications.setNotificationCategoryAsync(MARK_DONE_CATEGORY, [
    {
      identifier: MARK_DONE_ACTION,
      buttonTitle: '✨ Mark Done',
      options: { opensAppToForeground: true },
    },
    {
      identifier: SNOOZE_1H_ACTION,
      buttonTitle: '⏰ Snooze 1h',
      options: { opensAppToForeground: true },
    },
  ]);

  return finalStatus === 'granted';
};

export const scheduleBatchNotifications = async (
  reminderId: string,
  title: string,
  intervalDays: number,
  startDate: number = Date.now(),
  customEmoji?: string,
  ringModeOverride?: 'pulse' | 'long'
): Promise<{ notificationIds: string[], nextDueDate: number }> => {
  const notificationIds: string[] = [];
  let nextDueDate = startDate;
  
  const profile = await loadProfile();
  const userName = profile?.name || 'there';
  const strongRingsEnabled = profile?.strongRingsEnabled === true;
  const effectiveRingMode = ringModeOverride || profile?.ringMode || 'pulse';
  const useStrongChannel = !!ringModeOverride || strongRingsEnabled;
  const channelId = useStrongChannel
    ? (effectiveRingMode === 'long' ? 'reminders-strong-v3' : 'reminders-pulse-v3')
    : 'reminders-standard-v3';
  const priority = useStrongChannel
    ? (effectiveRingMode === 'long'
      ? Notifications.AndroidNotificationPriority.MAX
      : Notifications.AndroidNotificationPriority.HIGH)
    : Notifications.AndroidNotificationPriority.DEFAULT;
  
  let batchCount = 1;
  if (intervalDays > 0) {
    batchCount = Math.max(Math.ceil(30 / intervalDays), 5);
  }
  const finalBatchCount = Math.min(batchCount, 20);

  const now = Date.now();
  let startingMultiplier = 0;

  if (startDate < now && intervalDays > 0) {
    const diffMs = now - startDate;
    const intervalMs = intervalDays * 24 * 60 * 60 * 1000;
    const intervalsPassed = Math.floor(diffMs / intervalMs);
    startingMultiplier = intervalsPassed;
  }

  const emoji = customEmoji || getEmojiForTitle(title);
  let nextDueDateSet = false;

  for (let i = 0; i < finalBatchCount; i++) {
    const triggerDate = addDays(new Date(startDate), (startingMultiplier + i) * intervalDays);
    const triggerTimestamp = triggerDate.getTime();
    
    if (triggerTimestamp <= now) {
      continue;
    }

    if (!nextDueDateSet) {
      nextDueDate = triggerTimestamp;
      nextDueDateSet = true;
    }

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `${title} ${emoji}`,
        body: `Hey ${userName}, it's time for this! Ready to get it done?`,
        sound: true,
        priority,
        color: '#FFFFFF',
        data: { reminderId },
        categoryIdentifier: MARK_DONE_CATEGORY,
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: triggerTimestamp,
        channelId,
      } as any,
    });
    
    notificationIds.push(id);
  }

  return { notificationIds, nextDueDate };
};

export const cancelBatchNotifications = async (notificationIds: string[]) => {
  for (const id of notificationIds) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch (e) {
      console.warn(`Failed to cancel notification ${id}:`, e);
    }
  }
};

export const testLocalNotification = async () => {
  const profile = await loadProfile();
  const userName = profile?.name || 'there';
  const strongRingsEnabled = profile?.strongRingsEnabled === true;
  const ringMode = profile?.ringMode || 'pulse';
  const channelId = strongRingsEnabled
    ? (ringMode === 'long' ? 'reminders-strong-v3' : 'reminders-pulse-v3')
    : 'reminders-standard-v3';
  const priority = strongRingsEnabled
    ? (ringMode === 'long'
      ? Notifications.AndroidNotificationPriority.MAX
      : Notifications.AndroidNotificationPriority.HIGH)
    : Notifications.AndroidNotificationPriority.DEFAULT;

  const reminders = await loadReminders();
  if (reminders.length === 0) {
    alert("Please create at least one reminder to test!");
    return;
  }
  
  const testReminder = reminders[0];
  const emoji = getEmojiForTitle(testReminder.title);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: `${testReminder.title} ${emoji}`,
      body: `Hey ${userName}, it's time for this! Ready to get it done?`,
      sound: true,
      priority,
      color: '#FFFFFF',
      data: { reminderId: testReminder.id },
      categoryIdentifier: MARK_DONE_CATEGORY,
    },
    trigger: {
      type: SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 3,
      channelId,
    } as any,
  });
  console.log(`Test notification scheduled for ${testReminder.title} in 3 seconds.`);
};

export const snoozeReminder = async (reminderId: string, title: string) => {
  const profile = await loadProfile();
  const userName = profile?.name || 'there';
  const strongRingsEnabled = profile?.strongRingsEnabled === true;
  const ringMode = profile?.ringMode || 'pulse';
  const channelId = strongRingsEnabled
    ? (ringMode === 'long' ? 'reminders-strong-v3' : 'reminders-pulse-v3')
    : 'reminders-standard-v3';
  const emoji = getEmojiForTitle(title);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: `${title} ${emoji} (Snoozed)`,
      body: `Hey ${userName}, just a reminder since you snoozed this earlier!`,
      sound: true,
      color: '#FFFFFF',
      data: { reminderId },
      categoryIdentifier: MARK_DONE_CATEGORY,
    },
    trigger: {
      type: SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 3600, // 1 hour
      channelId,
    } as any,
  });
};

export const rebatchIfNeeded = async (reminder: Reminder): Promise<Reminder | null> => {
  // Simple check: if nextDueDate is in the past, reschedule
  if (isPast(new Date(reminder.nextDueDate))) {
    await cancelBatchNotifications(reminder.notificationIds);
    const { notificationIds, nextDueDate } = await scheduleBatchNotifications(
      reminder.id,
      reminder.title,
      reminder.intervalDays,
      reminder.startDate || reminder.nextDueDate
    );
    return { ...reminder, notificationIds, nextDueDate };
  }
  return null;
};
