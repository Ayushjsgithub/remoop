export interface Reminder {
  id: string;
  title: string;
  intervalDays: number;
  notificationIds: string[];
  createdAt: number;
  startDate: number;
  nextDueDate: number;
  customEmoji?: string;
  ringMode?: 'pulse' | 'long';
}

export type DashboardLayout = 'grid' | 'circles' | 'rings' | 'bar' | 'chips';

export interface UserProfile {
  name: string;
  avatarUri: string | null;
  fabColor: string;
  setupComplete: boolean;
  hapticsEnabled: boolean;
  strongRingsEnabled?: boolean;
  ringMode?: 'pulse' | 'long';
  dashboardLayout?: DashboardLayout;
  showHomePills?: boolean;
}

export interface ToDoTask {
  id: string;
  text: string;
  completed: boolean;
}

export interface ToDoList {
  id: string;
  title: string;
  tasks: ToDoTask[];
  createdAt: number;
  intervalDays: number;
  lastCompletedDate?: number;
  resetAt?: number;
  customEmoji?: string;
}

export interface QuickToDo {
  id: string;
  text: string;
  completed: boolean;
  isDaily: boolean;
  createdAt: number;
  lastCompletedAt?: number;
  resetAt?: number;
}
  
export type TodoTask = ToDoTask;  
export type TodoList = ToDoList;  
export type QuickTodo = QuickToDo; 
