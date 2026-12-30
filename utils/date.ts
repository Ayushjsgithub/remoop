import { formatDistanceToNow, isToday, isTomorrow, addDays, startOfDay, differenceInDays, differenceInCalendarDays, isSameDay } from 'date-fns';

export const formatDueDate = (timestamp: number): string => {
  const date = new Date(timestamp);
  const now = startOfDay(new Date());
  const target = startOfDay(date);

  if (isToday(date)) return 'Today';
  if (isTomorrow(date)) return 'Tomorrow';
  
  if (target < now) {
    const diff = differenceInDays(now, target);
    if (diff === 1) return 'Yesterday';
    if (diff < 7) return `${diff} days ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  const diff = differenceInDays(target, now);
  if (diff < 7) return `In ${diff} days`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export const formatNotificationTime = (timestamp: number): string => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

export const formatInterval = (days: number): string => {
  if (days === 0) return 'Once';
  if (days === 1) return 'Daily';
  if (days === 7) return 'Weekly';
  if (days === 14) return 'Biweekly';
  if (days === 30) return 'Monthly';
  return `Every ${days} days`;
};

export const calculateNextDueDate = (lastDate: number, intervalDays: number): number => {
  const nextDate = addDays(new Date(lastDate), intervalDays);
  return nextDate.getTime();
};

/**
 * Predicts if a reminder should occur on a given date based on its interval,
 * using the original startDate as the anchor point.
 */
export const isReminderOccurringOnDate = (reminder: { startDate?: number, createdAt: number, nextDueDate: number, intervalDays: number }, date: Date): boolean => {
  const anchorDate = startOfDay(new Date(reminder.startDate || reminder.createdAt));
  const targetDate = startOfDay(date);
  
  // Don't show markers before the actual start date
  if (targetDate < anchorDate) return false;

  // Handle One-time (Once) reminders
  if (reminder.intervalDays === 0) {
    return isSameDay(targetDate, anchorDate);
  }

  // Calculate if the target date lands on an interval multiple from the anchor
  const diffDays = differenceInCalendarDays(targetDate, anchorDate);
  return diffDays >= 0 && diffDays % reminder.intervalDays === 0;
};

/**
 * Predicts if a ToDo list should occur on a given date based on its interval.
 */
export const isToDoOccurringOnDate = (todo: { createdAt: number, intervalDays: number }, date: Date): boolean => {
  const anchorDate = startOfDay(new Date(todo.createdAt));
  const targetDate = startOfDay(date);
  
  if (targetDate < anchorDate) return false;

  if (todo.intervalDays === 0) {
    return isSameDay(targetDate, anchorDate);
  }

  const diffDays = differenceInCalendarDays(targetDate, anchorDate);
  return diffDays >= 0 && diffDays % todo.intervalDays === 0;
};


/**
 * Adjusts a date to a specific hour (0-23)
 */
export const setTimeOfDay = (date: Date, hour: number, minute: number = 0): number => {
  const newDate = new Date(date);
  newDate.setHours(hour, minute, 0, 0);
  return newDate.getTime();
};

/**
 * Determines if a reminder is currently due (today) or in the past (overdue).
 */
export const isDueNowOrPast = (nextDueDate: number): boolean => {
  const now = startOfDay(new Date());
  const due = startOfDay(new Date(nextDueDate));
  return due <= now;
};

/**
 * Normalizes the base date for rescheduling. 
 * If overdue, we anchor the next sequence to 'now'.
 * If early/on-time, we anchor it to the original scheduled date.
 */
export const calculateRescheduleBase = (currentNextDue: number): number => {
  // Return the original scheduled date to maintain strict intervals.
  // The completion time doesn't affect the next scheduled occurrence.
  return currentNextDue;
};
  
export const isTodoOccurringOnDate = isToDoOccurringOnDate; 
