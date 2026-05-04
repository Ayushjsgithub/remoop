import React, { useState, useCallback } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  FlatList,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format, addMonths, subMonths, isSameDay } from 'date-fns';
import { Colors, Spacing, Fonts, Radius } from '@/constants/theme';
import { Reminder, TodoList } from '@/utils/types';
import { loadReminders, syncReminders, completeReminderInStorage, deleteReminderFromStorage, loadTodoLists, toggleTask, deleteTodoList } from '@/utils/storage';
import { isReminderOccurringOnDate, isTodoOccurringOnDate, isDueNowOrPast } from '@/utils/date';
import { CalendarGrid } from '@/components/remoop/CalendarGrid';
import { Card } from '@/components/remoop/Card';
import { TodoGroupCard } from '@/components/remoop/TodoGroupCard';
import { SectionHeader } from '@/components/remoop/SectionHeader';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccentColor } from '@/context/ThemeColorContext';
import { useToast } from '../_layout';

export default function CalendarScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { accentColor } = useAccentColor();
  const { showToast } = useToast();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [todoLists, setTodoLists] = useState<TodoList[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');

  const params = useLocalSearchParams<{ date?: string }>();

  const fetchData = async () => {
    const reminderData = await syncReminders();
    const todoData = await loadTodoLists();
    setReminders(reminderData);
    setTodoLists(todoData);
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
      
      if (params.date) {
        const date = new Date(params.date);
        setSelectedDate(date);
        setCurrentDate(date);
      }
    }, [params.date])
  );

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

  const handleDatePress = (date: Date) => {
    setSelectedDate(date);
  };

  const handleCreateReminder = () => {
    router.push({ 
      pathname: '/add-edit', 
      params: { initialDate: selectedDate.toISOString() } 
    });
  };

  const handleComplete = async (id: string) => {
    await completeReminderInStorage(id);
    await fetchData();
  };

  const handleDelete = async (id: string) => {
    await deleteReminderFromStorage(id);
    await fetchData();
  };

  const handleTodoToggle = async (listId: string, taskId: string) => {
    const list = todoLists.find(l => l.id === listId);
    if (!list) return;

    const task = list.tasks.find(t => t.id === taskId);
    const isMarkingDone = task && !task.completed;

    await toggleTask(listId, taskId);
    await fetchData();

    if (isMarkingDone) {
      const updatedList = (await loadTodoLists()).find(l => l.id === listId);
      if (updatedList) {
        const completedCount = updatedList.tasks.filter(t => t.completed).length;
        const totalCount = updatedList.tasks.length;
        const percentage = Math.round((completedCount / totalCount) * 100);

        if (percentage === 100) {
          showToast(`Checklist Complete! 🥳`, 'success');
        } else {
          showToast(`Progress: ${percentage}%`, 'info');
        }
      }
    }
  };

  const handleTodoDelete = async (listId: string) => {
    await deleteTodoList(listId);
    await fetchData();
  };

  const selectedDayReminders = reminders.filter(r => {
    const isStrictlyOccurring = isReminderOccurringOnDate(r, selectedDate);
    const matchesSearch = r.title.toLowerCase().includes(searchQuery.toLowerCase());
    if (isSameDay(selectedDate, new Date())) {
      return (isStrictlyOccurring || isDueNowOrPast(r.nextDueDate)) && matchesSearch;
    }
    return isStrictlyOccurring && matchesSearch;
  });

  const selectedDayTodos = todoLists.filter(t => {
    const isStrictlyOccurring = isTodoOccurringOnDate(t, selectedDate);
    const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase());
    if (isSameDay(selectedDate, new Date())) {
      const hasUncompleted = !t.tasks.every(task => task.completed);
      return (isStrictlyOccurring || hasUncompleted) && matchesSearch;
    }
    return isStrictlyOccurring && matchesSearch;
  });

  // Combine both for the FlatList with a separator if both exist
  const combinedItems: any[] = [];
  if (selectedDayReminders.length > 0) {
    combinedItems.push(...selectedDayReminders);
  }
  if (selectedDayTodos.length > 0) {
    if (selectedDayReminders.length > 0) {
      combinedItems.push({ id: 'todo-separator', isSeparator: true, title: 'ToDos' });
    }
    combinedItems.push(...selectedDayTodos);
  }

  const isFutureDate = selectedDate > new Date() && !isSameDay(selectedDate, new Date());

  return (
    <View style={[styles.container, { paddingTop: insets.top + Spacing.huge }]}>
      <View style={styles.header}>
        <View style={{ width: 28 }} />
        <View style={styles.monthSelector}>
          <TouchableOpacity onPress={prevMonth}>
            <Ionicons name="chevron-back" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
          <Text style={styles.monthText}>{format(currentDate, 'MMMM yyyy')}</Text>
          <TouchableOpacity onPress={nextMonth}>
            <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <View style={{ width: 28 }} />
      </View>

      <FlatList
        data={combinedItems}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            <CalendarGrid 
              currentDate={currentDate}
              reminders={reminders}
              todoLists={todoLists}
              onDatePress={handleDatePress}
              accentColor={accentColor}
              onSwipeNext={nextMonth}
              onSwipePrev={prevMonth}
            />

            <View style={styles.hintContainer}>
              <Ionicons name="information-circle-outline" size={14} color={Colors.textMuted} />
              <Text style={styles.hintText}>
                You can backdate reminders just by selecting a past date.
              </Text>
            </View>

            <View style={styles.searchBarContainer}>
              <Ionicons name="search" size={18} color={Colors.textMuted} />
              <TextInput
                style={styles.searchBar}
                placeholder="Search items..."
                placeholderTextColor={Colors.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
                clearButtonMode="while-editing"
              />
            </View>

            <SectionHeader 
              title={isSameDay(selectedDate, new Date()) ? "Today's Schedule" : format(selectedDate, 'MMM d') + " Schedule"} 
              actionLabel="Add New"
              onAction={handleCreateReminder}
            />
          </>
        }
        renderItem={({ item }) => {
          if (item.isSeparator) {
            return (
              <SectionHeader 
                title={item.title} 
                actionLabel="" 
                onAction={() => {}} 
              />
            );
          }
          if ('tasks' in item) {
            return (
              <View style={{ marginBottom: Spacing.md }}>
                <TodoGroupCard 
                  list={item} 
                  onToggle={handleTodoToggle} 
                  onDelete={handleTodoDelete} 
                  onEdit={(id) => router.push({ pathname: '/add-edit', params: { toDoId: id } })}
                  isUpcoming={isFutureDate}
                />
              </View>
            );
          }
          return (
            <Card 
              reminder={item} 
              onEdit={(id) => router.push({ pathname: '/add-edit', params: { reminderId: id } })} 
              onDelete={handleDelete} 
              onComplete={handleComplete}
            />
          );
        }}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={[styles.emptyIconContainer, { backgroundColor: accentColor + '10' }]}>
              <Ionicons name="sunny-outline" size={48} color={accentColor} />
            </View>
            <Text style={styles.emptyTitle}>All Clear!</Text>
            <Text style={styles.emptyText}>Nothing scheduled — enjoy your free time! 🌴</Text>
            <TouchableOpacity 
              style={[styles.emptyAddBtn, { backgroundColor: accentColor }]} 
              onPress={handleCreateReminder}
            >
              <Text style={styles.emptyAddBtnText}>Add Something</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  monthSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  monthText: {
    fontSize: 16,
    fontFamily: Fonts.bold,
    color: Colors.textPrimary,
    minWidth: 120,
    textAlign: 'center',
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  searchBar: {
    flex: 1,
    color: Colors.textPrimary,
    fontFamily: Fonts.medium,
    fontSize: 14,
    padding: 0,
  },
  listContent: {
    paddingBottom: 160,
  },
  hintContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    marginTop: -Spacing.sm, // Bring closer to calendar
  },
  hintText: {
    color: Colors.textMuted,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
  emptyContainer: {
    padding: Spacing.huge,
    alignItems: 'center',
    marginTop: Spacing.huge,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: Fonts.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontFamily: Fonts.medium,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  emptyAddBtn: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
  },
  emptyAddBtnText: {
    color: '#000',
    fontFamily: Fonts.bold,
    fontSize: 16,
  },
  linkText: {
    fontFamily: Fonts.bold,
    marginTop: Spacing.xs,
  },
});
