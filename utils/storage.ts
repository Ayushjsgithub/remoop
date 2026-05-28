import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { Reminder, UserProfile, ToDoList, ToDoTask, QuickToDo } from './types';
import { rebatchIfNeeded, cancelBatchNotifications, scheduleBatchNotifications } from './notifications';
import { calculateRescheduleBase } from './date';
import { loadProfile, saveProfile, isProfileSetup } from './profileStorage';
export { loadProfile, saveProfile, isProfileSetup };

const STORAGE_KEY = 'REMOOP_REMINDERS';
const HISTORY_KEY = 'REMOOP_HISTORY';
const TODOS_KEY = 'REMOOP_TODOS';
const QUICK_TODOS_KEY = 'REMOOP_QUICK_TODOS';
const GRID_ORDER_KEY = 'REMOOP_GRID_ORDER';
const TOOLTIP_SEEN_KEY = 'REMOOP_TOOLTIP_SEEN';

export const isTooltipSeen = async (): Promise<boolean> => {
  try {
    const data = await AsyncStorage.getItem(TOOLTIP_SEEN_KEY);
    return data === 'true';
  } catch (e) {
    return false;
  }
};

export const markTooltipSeen = async (): Promise<void> => {
  try {
    await AsyncStorage.setItem(TOOLTIP_SEEN_KEY, 'true');
  } catch (e) {
    console.error('Failed to mark tooltip seen:', e);
  }
};

export const DEFAULT_GRID_ORDER = ['total', 'tomorrow', 'month', 'todos'];

export const loadGridOrder = async (): Promise<string[]> => {
  try {
    const data = await AsyncStorage.getItem(GRID_ORDER_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      // Ensure all exactly 4 keys exist in case we added/removed categories later
      if (parsed.length === 4 && parsed.includes('total')) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to load grid order:', e);
  }
  return DEFAULT_GRID_ORDER;
};

export const saveGridOrder = async (order: string[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(GRID_ORDER_KEY, JSON.stringify(order));
  } catch (e) {
    console.error('Failed to save grid order:', e);
  }
};

export const loadReminders = async (): Promise<Reminder[]> => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to load reminders:', e);
    return [];
  }
};

let isSyncing = false;

/**
 * Loads all reminders and automatically re-batches any that have passed their due date.
 * Saves the updated reminders back to storage if any changes occurred.
 */
export const syncReminders = async (): Promise<Reminder[]> => {
  if (isSyncing) return await loadReminders();
  isSyncing = true;
  
  try {
    const reminders = await loadReminders();
    let hasChanges = false;
    const updatedReminders = [...reminders];

    for (let i = 0; i < updatedReminders.length; i++) {
      const result = await rebatchIfNeeded(updatedReminders[i]);
      if (result) {
        updatedReminders[i] = result;
        hasChanges = true;
      }
    }

    if (hasChanges) {
      await saveReminders(updatedReminders);
    }

    return updatedReminders;
  } finally {
    isSyncing = false;
  }
};

export const saveReminders = async (reminders: Reminder[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(reminders));
  } catch (e) {
    console.error('Failed to save reminders:', e);
  }
};

export const addReminder = async (reminder: Reminder): Promise<void> => {
  const current = await loadReminders();
  await saveReminders([...current, reminder]);
};

export const updateReminderInStorage = async (id: string, updates: Partial<Reminder>): Promise<void> => {
  const current = await loadReminders();
  const index = current.findIndex(r => r.id === id);
  if (index !== -1) {
    current[index] = { ...current[index], ...updates };
    await saveReminders(current);
  }
};

export const completeReminderInStorage = async (id: string): Promise<void> => {
  const current = await loadReminders();
  const index = current.findIndex(r => r.id === id);
  
  if (index !== -1) {
    const reminder = current[index];
    
    // 1. Clear old pending notifications
    await cancelBatchNotifications(reminder.notificationIds);
    
    // 2. Calculate the next occurrence by adding the interval to the current base
    const base = calculateRescheduleBase(reminder.nextDueDate);
    const nextStart = base + (reminder.intervalDays * 24 * 60 * 60 * 1000);
    
    // 3. Reschedule the next batch from this new future anchor
    const { notificationIds, nextDueDate } = await scheduleBatchNotifications(
      reminder.id,
      reminder.title,
      reminder.intervalDays,
      nextStart
    );
    
    
    // 4. Archive a snapshot to history
    await addToHistory({
      ...reminder,
      completedAt: Date.now()
    });

    // 5. Update the reminder record (for recurring) or remove (for Once)
    if (reminder.intervalDays === 0) {
      await saveReminders(current.filter(r => r.id !== id));
    } else {
      current[index] = {
        ...reminder,
        notificationIds,
        nextDueDate
      };
      await saveReminders(current);
    }
  }
};

export const loadHistory = async (): Promise<any[]> => {
  try {
    const data = await AsyncStorage.getItem(HISTORY_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to load history:', e);
    return [];
  }
};

export const addToHistory = async (snapshot: any): Promise<void> => {
  const current = await loadHistory();
  // Keep only the last 50 items to prevent storage bloat
  const updated = [snapshot, ...current].slice(0, 50);
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
};

export const clearHistory = async (): Promise<void> => {
  await AsyncStorage.removeItem(HISTORY_KEY);
};

export const deleteReminderFromStorage = async (id: string): Promise<void> => {
  const current = await loadReminders();
  const reminderToDelete = current.find(r => r.id === id);
  if (reminderToDelete) {
    await cancelBatchNotifications(reminderToDelete.notificationIds);
  }
  await saveReminders(current.filter(r => r.id !== id));
};

export const exportData = async (): Promise<string> => {
  const [reminders, profile, todos, todoLists, history] = await Promise.all([
    loadReminders(),
    loadProfile(),
    loadToDos(),
    loadToDoLists(),
    loadHistory(),
  ]);

  // Strip avatarUri from export because local file paths break when imported on a new device
  const exportProfile = profile ? { ...profile, avatarUri: null } : null;

  return JSON.stringify({ reminders, profile: exportProfile, todos, todoLists, history }, null, 2);
};

export const importData = async (jsonString: string): Promise<void> => {
  try {
    const data = JSON.parse(jsonString);
    if (data.reminders) {
      await saveReminders(data.reminders);
    }
    if (data.profile) {
      await saveProfile(data.profile);
    }
    if (data.todos) {
      await saveToDos(data.todos);
    }
    if (data.todoLists) {
      await saveToDoLists(data.todoLists);
    }
    if (data.history) {
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(data.history));
    }
  } catch (e) {
    throw new Error('Invalid data format');
  }
};

export const rescheduleAllNotifications = async (): Promise<void> => {
  try {
    const reminders = await loadReminders();
    const updatedReminders = [...reminders];
    
    for (let i = 0; i < updatedReminders.length; i++) {
      const reminder = updatedReminders[i];
      await cancelBatchNotifications(reminder.notificationIds);
      
      const { notificationIds, nextDueDate } = await scheduleBatchNotifications(
        reminder.id,
        reminder.title,
        reminder.intervalDays,
        reminder.nextDueDate
      );
      
      updatedReminders[i] = {
        ...reminder,
        notificationIds,
        nextDueDate
      };
    }
    
    await saveReminders(updatedReminders);
  } catch (e) {
    console.error('Failed to reschedule notifications:', e);
  }
};

export const loadToDoLists = async (): Promise<ToDoList[]> => {
  try {
    const data = await AsyncStorage.getItem(TODOS_KEY);
    let lists: ToDoList[] = data ? JSON.parse(data) : [];
    
    // Safety check for old schema
    lists = lists.filter(l => Array.isArray(l.tasks));
    
    // Auto-untick logic for daily lists if a new day has started
    let hasChanges = false;
    const now = Date.now();
    const today = new Date(now).setHours(0, 0, 0, 0);

    const updatedLists = lists.map(list => {
      // Migrate old isDaily lists if any
      if (list.intervalDays === undefined) {
        list.intervalDays = (list as any).isDaily ? 1 : 0;
        hasChanges = true;
      }

      if (list.intervalDays > 0 && list.lastCompletedDate) {
        const completedDay = new Date(list.lastCompletedDate).setHours(0, 0, 0, 0);
        const resetDay = completedDay + (list.intervalDays * 24 * 60 * 60 * 1000);
        if (today >= resetDay) {
          hasChanges = true;
          // Uncheck all subtasks
          const resetTasks = list.tasks.map(t => ({ ...t, completed: false }));
          return { ...list, tasks: resetTasks, lastCompletedDate: undefined, resetAt: now };
        }
      }
      return list;
    });

    if (hasChanges) {
      await saveToDoLists(updatedLists);
    }
    return updatedLists;
  } catch (e) {
    console.error('Failed to load ToDo lists:', e);
    return [];
  }
};

export const saveToDoLists = async (lists: ToDoList[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(TODOS_KEY, JSON.stringify(lists));
  } catch (e) {
    console.error('Failed to save ToDo lists:', e);
  }
};

export const addToDoList = async (title: string, taskTexts: string[], intervalDays: number, customEmoji?: string): Promise<void> => {
  const current = await loadToDoLists();
  
  const newTasks = taskTexts.map(text => ({
    id: Math.random().toString(36).substring(7),
    text,
    completed: false
  }));

  const newList: ToDoList = {
    id: Date.now().toString(),
    title,
    tasks: newTasks,
    createdAt: Date.now(),
    intervalDays,
    customEmoji
  };
  await saveToDoLists([newList, ...current]);
};

export const updateToDoList = async (id: string, title: string, taskTexts: string[], intervalDays: number, customEmoji?: string): Promise<void> => {
  const current = await loadToDoLists();
  const listIndex = current.findIndex(l => l.id === id);
  if (listIndex !== -1) {
    const list = current[listIndex];
    const newTasks = taskTexts.map(text => {
      const existing = list.tasks.find(t => t.text === text);
      if (existing) return existing;
      return {
        id: Math.random().toString(36).substring(7),
        text,
        completed: false
      };
    });

    current[listIndex] = {
      ...list,
      title,
      tasks: newTasks,
      intervalDays,
      customEmoji
    };
    await saveToDoLists(current);
  }
};

export const toggleTask = async (listId: string, taskId: string): Promise<void> => {
  const current = await loadToDoLists();
  const listIndex = current.findIndex(l => l.id === listId);
  if (listIndex !== -1) {
    const list = current[listIndex];
    const taskIndex = list.tasks.findIndex(t => t.id === taskId);
    if (taskIndex !== -1) {
      const task = list.tasks[taskIndex];
      const newTasks = [...list.tasks];
      newTasks[taskIndex] = { ...task, completed: !task.completed };
      
      const allCompleted = newTasks.every(t => t.completed);
      
      current[listIndex] = {
        ...list,
        tasks: newTasks,
        lastCompletedDate: allCompleted ? Date.now() : undefined
      };
      await saveToDoLists(current);
    }
  }
};

export const deleteToDoList = async (listId: string): Promise<void> => {
  const current = await loadToDoLists();
  await saveToDoLists(current.filter(l => l.id !== listId));
};

export const loadToDos = async (): Promise<QuickToDo[]> => {
  try {
    const data = await AsyncStorage.getItem(QUICK_TODOS_KEY);
    let todos: QuickToDo[] = data ? JSON.parse(data) : [];
    
    // Auto-reset daily ToDos
    let hasChanges = false;
    const now = Date.now();
    const today = new Date(now).setHours(0, 0, 0, 0);

    const updatedToDos = todos.map(todo => {
      if (todo.isDaily && todo.completed && todo.lastCompletedAt) {
        const completedDay = new Date(todo.lastCompletedAt).setHours(0, 0, 0, 0);
        if (today > completedDay) {
          hasChanges = true;
          return { ...todo, completed: false, lastCompletedAt: undefined, resetAt: now };
        }
      }
      return todo;
    });

    if (hasChanges) {
      await saveToDos(updatedToDos);
      return updatedToDos;
    }
    
    return todos;
  } catch (e) {
    console.error('Failed to load quick ToDos:', e);
    return [];
  }
};

export const saveToDos = async (todos: QuickToDo[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(QUICK_TODOS_KEY, JSON.stringify(todos));
  } catch (e) {
    console.error('Failed to save quick ToDos:', e);
  }
};

export const addToDo = async (text: string, isDaily: boolean): Promise<void> => {
  const current = await loadToDos();
  const newToDo: QuickToDo = {
    id: Crypto.randomUUID(),
    text,
    completed: false,
    isDaily,
    createdAt: Date.now(),
  };
  await saveToDos([newToDo, ...current]);
};

export const toggleToDo = async (id: string): Promise<void> => {
  const current = await loadToDos();
  const index = current.findIndex(t => t.id === id);
  if (index !== -1) {
    const todo = current[index];
    const newCompleted = !todo.completed;
    current[index] = {
      ...todo,
      completed: newCompleted,
      lastCompletedAt: newCompleted ? Date.now() : undefined
    };
    await saveToDos(current);
  }
};

export const deleteToDo = async (id: string): Promise<void> => {
  const current = await loadToDos();
  await saveToDos(current.filter(t => t.id !== id));
};

export const seedData = async (): Promise<void> => {
  const reminders: Reminder[] = [
    {
      id: 'seed-1',
      title: 'Water Plants',
      intervalDays: 3,
      nextDueDate: Date.now() - 3600000, // 1 hour ago (Due)
      startDate: Date.now() - 10 * 24 * 60 * 60 * 1000,
      notificationIds: [],
      createdAt: Date.now() - 10 * 24 * 60 * 60 * 1000,
    },
    {
      id: 'seed-2',
      title: 'Workout',
      intervalDays: 1,
      nextDueDate: Date.now() + 24 * 60 * 60 * 1000, // Tomorrow
      startDate: Date.now() - 5 * 24 * 60 * 60 * 1000,
      notificationIds: [],
      createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
    },
    {
      id: 'seed-3',
      title: 'Read Book',
      intervalDays: 7,
      nextDueDate: Date.now() - 7200000, // 2 hours ago (Due)
      startDate: Date.now() - 30 * 24 * 60 * 60 * 1000,
      notificationIds: [],
      createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
    }
  ];

  const history = [
    { id: 'seed-1', title: 'Water Plants', completedAt: Date.now() - 3 * 24 * 60 * 60 * 1000, intervalDays: 3 },
    { id: 'seed-1', title: 'Water Plants', completedAt: Date.now() - 6 * 24 * 60 * 60 * 1000, intervalDays: 3 },
    { id: 'seed-2', title: 'Workout', completedAt: Date.now() - 1 * 24 * 60 * 60 * 1000, intervalDays: 1 },
    { id: 'seed-2', title: 'Workout', completedAt: Date.now() - 2 * 24 * 60 * 60 * 1000, intervalDays: 1 },
    { id: 'seed-2', title: 'Workout', completedAt: Date.now() - 3 * 24 * 60 * 60 * 1000, intervalDays: 1 },
  ];

  const toDoLists: ToDoList[] = [
    {
      id: 'seed-todo-1',
      title: 'Morning Routine',
      intervalDays: 1,
      tasks: [
        { id: 't1', text: 'Drink water', completed: true },
        { id: 't2', text: 'Meditate', completed: false },
        { id: 't3', text: 'Stretch', completed: false },
      ],
      createdAt: Date.now(),
    },
    {
      id: 'seed-todo-2',
      title: 'Weekend Groceries',
      intervalDays: 7,
      tasks: [
        { id: 'g1', text: 'Milk', completed: false },
        { id: 'g2', text: 'Eggs', completed: false },
        { id: 'g3', text: 'Bread', completed: false },
      ],
      createdAt: Date.now(),
    }
  ];

  await saveReminders(reminders);
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  await saveToDoLists(toDoLists);
};
  
export const loadTodoLists = loadToDoLists;  
export const saveTodoLists = saveToDoLists;  
export const addTodoList = addToDoList;  
export const updateTodoList = updateToDoList;  
export const deleteTodoList = deleteToDoList;  
export const loadTodos = loadToDos;  
export const saveTodos = saveToDos;  
export const addTodo = addToDo;  
export const toggleTodo = toggleToDo;  
export const deleteTodo = deleteToDo; 
