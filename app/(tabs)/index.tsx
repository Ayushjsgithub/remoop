import { Card } from "@/components/remoop/Card";
import { CategoryCard } from "@/components/remoop/CategoryCard";
import { ConfirmDialog } from "@/components/remoop/ConfirmDialog";
import { EmptyState } from "@/components/remoop/EmptyState";
import { Header } from "@/components/remoop/Header";
import { SectionHeader } from "@/components/remoop/SectionHeader";
import { SummaryBanner } from "@/components/remoop/SummaryBanner";
import { ConfettiBurst } from "@/components/remoop/ConfettiBurst";
import { TodoGroupCard } from "@/components/remoop/TodoGroupCard";
import { DraggableDashboardGrid } from "@/components/remoop/DraggableDashboardGrid";
import { Colors, Spacing } from "@/constants/theme";

import { useAccentColor } from "@/context/ThemeColorContext";
import {
  completeReminderInStorage,
  deleteReminderFromStorage,
  updateReminderInStorage,
  loadHistory,
  loadReminders,
  loadTodoLists,
  deleteTodoList,
  toggleTask,
  syncReminders,
  loadGridOrder,
  DEFAULT_GRID_ORDER,
  isTooltipSeen,
  markTooltipSeen,
} from "@/utils/storage";
import { loadProfile } from "@/utils/profileStorage";
import { isDueNowOrPast } from "@/utils/date";
import { Reminder, UserProfile, TodoList } from "@/utils/types";
import { snoozeReminder } from "@/utils/notifications";

import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState, useEffect } from "react";
import {
  SectionList,
  RefreshControl,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToast } from "../_layout";
import { Ionicons } from "@expo/vector-icons";
import { Fonts, Radius, Shadows } from "@/constants/theme";
import Animated, { FadeInUp, FadeOut, useSharedValue } from "react-native-reanimated";

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { accentColor } = useAccentColor();
  const { showToast } = useToast();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [todoLists, setTodoLists] = useState<TodoList[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [gridOrder, setGridOrder] = useState<string[]>(DEFAULT_GRID_ORDER);
  const [showTooltip, setShowTooltip] = useState(false);

  const fetchData = async (forceSync = false) => {
    const [reminderData, profileData, historyData, todosData, gridData, tooltipSeen] = await Promise.all([
      forceSync ? syncReminders() : loadReminders(),
      loadProfile(),
      loadHistory(),
      loadTodoLists(),
      loadGridOrder(),
      isTooltipSeen(),
    ]);

    setProfile(profileData);
    setHistory(historyData);
    setTodoLists(todosData);
    setGridOrder(gridData);
    setShowTooltip(!tooltipSeen);

    // Sort by nextDueDate
    const sorted = [...reminderData].sort(
      (a, b) => a.nextDueDate - b.nextDueDate,
    );
    setReminders(sorted);
  };

  const dismissTooltip = async () => {
    setShowTooltip(false);
    await markTooltipSeen();
  };


  useFocusEffect(
    useCallback(() => {
      fetchData(true);
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData(true);
    setRefreshing(false);
  };

  const handleEdit = (id: string) => {
    router.push({ pathname: "/add-edit", params: { reminderId: id } });
  };

  const handleDeletePress = (id: string) => {
    setDeleteId(id);
  };

  const confirmDelete = async () => {
    if (deleteId) {
      await deleteReminderFromStorage(deleteId);
      await fetchData(false);
      showToast('Reminder deleted', 'info');
    }
    setDeleteId(null);
  };

  const handleComplete = async (id: string) => {
    await completeReminderInStorage(id);
    await fetchData(false);
    showToast('Awesome! Task completed');
  };

  const handleSnooze = async (id: string) => {
    const reminder = reminders.find(r => r.id === id);
    if (reminder) {
      const snoozedTime = Date.now() + 60 * 60 * 1000;
      await snoozeReminder(id, reminder.title);
      await updateReminderInStorage(id, { nextDueDate: snoozedTime });
      await fetchData(false);
      showToast('Snoozed for 1 hour ⏰', 'info');
    }
  };

  const handleTodoToggle = async (listId: string, taskId: string) => {
    const list = todoLists.find(l => l.id === listId);
    if (!list) return;

    const task = list.tasks.find(t => t.id === taskId);
    const isMarkingDone = task && !task.completed;

    await toggleTask(listId, taskId);
    await fetchData(false);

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
    await fetchData(false);
    showToast('ToDo deleted', 'info');
  };

  const [confettis, setConfettis] = useState<{ id: number, x: number, y: number }[]>([]);
  const scrollY = useSharedValue(0);

  const triggerConfetti = (x: number, y: number) => {
    const id = Date.now();
    setConfettis(prev => [...prev, { id, x, y }]);
    setTimeout(() => {
      setConfettis(prev => prev.filter(c => c.id !== id));
    }, 2000);
  };

  const todayRemindersCount = reminders.filter((r) => {
    const today = new Date().setHours(0, 0, 0, 0);
    const reminderDate = new Date(r.nextDueDate).setHours(0, 0, 0, 0);
    return reminderDate === today;
  }).length;

  const tomorrowCount = reminders.filter((r) => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomStart = tomorrow.setHours(0, 0, 0, 0);
    const reminderDate = new Date(r.nextDueDate).setHours(0, 0, 0, 0);
    return tomStart === reminderDate;
  }).length;

  const thisMonthCount = reminders.reduce((total, r) => {
    const now = new Date();
    const endOfMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
      23,
      59,
      59,
    ).getTime();

    let occurrences = 0;
    let nextPop = r.nextDueDate;

    while (nextPop <= endOfMonth) {
      occurrences++;
      if (r.intervalDays === 0) break; // Avoid infinite loop for non-recurring
      // Calculate next pop by adding interval days in milliseconds
      nextPop += r.intervalDays * 24 * 60 * 60 * 1000;
    }
    return total + occurrences;
  }, 0);

  const ongoingReminders = reminders.filter(r => isDueNowOrPast(r.nextDueDate));
  const upcomingReminders = reminders.filter(r => !isDueNowOrPast(r.nextDueDate)).slice(0, 5);

  const activeTodos = todoLists.filter(list => !list.tasks.every(t => t.completed));
  const upcomingTodos = todoLists.filter(list => list.tasks.every(t => t.completed) && list.intervalDays > 0);

  const totalTodoTasksCount = todoLists.reduce((acc, list) => {
    return acc + list.tasks.filter(t => !t.completed).length;
  }, 0);

  const hasOngoingItems = ongoingReminders.length > 0 || activeTodos.length > 0;

  const sections = [
    {
      title: 'ToDos',
      data: activeTodos,
      type: 'todo',
      isVisible: activeTodos.length > 0,
    },
    {
      title: 'Ongoing Reminders',
      data: ongoingReminders,
      type: 'reminder',
      isVisible: ongoingReminders.length > 0,
    },
    {
      title: 'Upcoming Reminders',
      data: upcomingReminders,
      type: 'reminder',
      isUpcoming: true,
      isVisible: upcomingReminders.length > 0,
    },
    {
      title: 'Upcoming ToDos',
      data: upcomingTodos,
      type: 'todo',
      isUpcoming: true,
      isVisible: upcomingTodos.length > 0,
    },
  ].filter(s => s.isVisible);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Header
        profile={profile}
        scrollY={scrollY}
        stats={{
          total: reminders.length,
          tomorrow: tomorrowCount,
          month: thisMonthCount,
          todos: totalTodoTasksCount,
        }}
        onPressStat={(key) => {
          if (key === 'tomorrow') {
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            router.push({
              pathname: '/(tabs)/explore',
              params: { date: tomorrow.toISOString() },
            });
          } else {
            router.push('/(tabs)/explore');
          }
        }}
      />

      {/* Global Confetti Overlay */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {confettis.map(c => (
          <ConfettiBurst key={c.id} x={c.x} y={c.y} color={accentColor} />
        ))}
      </View>

      <SectionList<any, any>
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        initialNumToRender={6}
        maxToRenderPerBatch={8}
        windowSize={5}
        onScroll={(e) => {
          scrollY.value = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
        ListHeaderComponent={
          <>
            {!bannerDismissed && (
              <SummaryBanner 
                count={todayRemindersCount} 
                onDismiss={() => setBannerDismissed(true)} 
              />
            )}
            {showTooltip && (
              <Animated.View 
                entering={FadeInUp.duration(600).springify()}
                exiting={FadeOut.duration(300)}
                style={styles.tooltipWrapper}
              >
                <View style={[styles.tooltipContainer, { borderColor: accentColor + '40' }]}>
                  <Ionicons name="hand-right-outline" size={18} color={accentColor} />
                  <Text style={styles.tooltipText}>Hold & drag to rearrange</Text>
                  <TouchableOpacity onPress={dismissTooltip} style={styles.tooltipClose}>
                    <Ionicons name="close" size={16} color={Colors.textMuted} />
                  </TouchableOpacity>
                </View>
                <View style={[styles.tooltipArrow, { borderTopColor: accentColor + '40' }]} />
              </Animated.View>
            )}
            {profile?.showHomePills !== false && (() => {
              const layout = profile?.dashboardLayout || 'circles';
              const items = [
                {
                  key: 'total',
                  label: 'Total',
                  count: reminders.length,
                  color: Colors.pastelLavender,
                  icon: 'albums-outline' as const,
                  onPress: () => router.push('/(tabs)/explore'),
                },
                {
                  key: 'tomorrow',
                  label: 'Tmrw',
                  count: tomorrowCount,
                  color: Colors.pastelMint,
                  icon: 'calendar-outline' as const,
                  onPress: () => {
                    const tomorrow = new Date();
                    tomorrow.setDate(tomorrow.getDate() + 1);
                    router.push({
                      pathname: '/(tabs)/explore',
                      params: { date: tomorrow.toISOString() },
                    });
                  },
                },
                {
                  key: 'month',
                  label: 'Month',
                  count: thisMonthCount,
                  color: Colors.pastelPeach,
                  icon: 'time-outline' as const,
                  onPress: () => router.push('/(tabs)/explore'),
                },
                {
                  key: 'todos',
                  label: 'ToDos',
                  count: totalTodoTasksCount,
                  color: Colors.pastelSky,
                  icon: 'checkbox-outline' as const,
                  onPress: () => router.push('/(tabs)/explore'),
                },
              ];

              if (layout === 'grid') {
                return (
                  <DraggableDashboardGrid
                    order={gridOrder}
                    setOrder={setGridOrder}
                    items={{
                      total: (variant) => (
                        <CategoryCard
                          variant={variant}
                          title="Total"
                          count={reminders.length}
                          icon="albums-outline"
                          color={Colors.pastelLavender}
                          onPress={() => router.push('/(tabs)/explore')}
                          style={{ width: '100%', height: '100%' }}
                        />
                      ),
                      tomorrow: (variant) => (
                        <CategoryCard
                          variant={variant}
                          title="Tomorrow"
                          count={tomorrowCount}
                          icon="calendar-outline"
                          color={Colors.pastelMint}
                          onPress={items[1].onPress}
                          style={{ width: '100%', height: '100%' }}
                        />
                      ),
                      month: (variant) => (
                        <CategoryCard
                          variant={variant}
                          title="This Month"
                          count={thisMonthCount}
                          icon="time-outline"
                          color={Colors.pastelPeach}
                          onPress={() => router.push('/(tabs)/explore')}
                          style={{ width: '100%', height: '100%' }}
                        />
                      ),
                      todos: (variant) => (
                        <CategoryCard
                          variant={variant}
                          title="ToDos"
                          count={totalTodoTasksCount}
                          icon="checkbox-outline"
                          color={Colors.pastelSky}
                          label="Task"
                          onPress={() => router.push('/(tabs)/explore')}
                          style={{ width: '100%', height: '100%' }}
                        />
                      ),
                    }}
                  />
                );
              }

              if (layout === 'rings') {
                return (
                  <View style={styles.circlePillsRow}>
                    {items.map((item) => (
                      <TouchableOpacity
                        key={item.key}
                        activeOpacity={0.85}
                        onPress={item.onPress}
                        style={[styles.ringPill, { borderColor: item.color }]}
                      >
                        <Ionicons name={item.icon} size={16} color={item.color} />
                        <Text style={[styles.ringPillCount, { color: Colors.textPrimary }]}>{item.count}</Text>
                        <Text style={[styles.ringPillLabel, { color: item.color }]}>{item.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                );
              }

              if (layout === 'bar') {
                return (
                  <View style={styles.dashboardRowWrap}>
                    <View style={styles.glassBar}>
                      {items.map((item, idx) => (
                        <TouchableOpacity
                          key={item.key}
                          activeOpacity={0.75}
                          onPress={item.onPress}
                          style={[
                            styles.glassBarItem,
                            idx < items.length - 1 && styles.glassBarDivider,
                          ]}
                        >
                          <Text style={[styles.glassBarCount, { color: item.color }]} numberOfLines={1}>{item.count}</Text>
                          <Text style={styles.glassBarLabel} numberOfLines={1}>{item.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                );
              }

              if (layout === 'chips') {
                return (
                  <View style={styles.dashboardRowWrap}>
                    <View style={styles.slimChipsRow}>
                      {items.map((item) => (
                        <TouchableOpacity
                          key={item.key}
                          activeOpacity={0.8}
                          onPress={item.onPress}
                          style={[styles.slimChip, { backgroundColor: item.color }]}
                        >
                          <Ionicons name={item.icon} size={12} color="#000000" />
                          <Text style={styles.slimChipText} numberOfLines={1} adjustsFontSizeToFit>
                            {item.count} {item.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                );
              }

              return (
                <View style={styles.circlePillsRow}>
                  {items.map((item) => (
                    <TouchableOpacity
                      key={item.key}
                      activeOpacity={0.85}
                      onPress={item.onPress}
                      style={[styles.circlePill, { backgroundColor: item.color }]}
                    >
                      <Ionicons name={item.icon} size={18} color="#000000" />
                      <Text style={styles.circlePillCount}>{item.count}</Text>
                      <Text style={styles.circlePillLabel}>{item.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              );
            })()}
          </>
        }
        renderSectionHeader={({ section: { title, isUpcoming } }) => (
          <View style={isUpcoming && { opacity: hasOngoingItems ? 0.5 : 1 }}>
            <SectionHeader 
              title={title} 
              onAction={() => router.push('/(tabs)/explore')} 
              actionLabel={isUpcoming ? "See All" : ""} 
            />
          </View>
        )}
        renderItem={({ item, section }) => {
          if (section.type === 'todo') {
            return (
              <View style={section.isUpcoming && { opacity: hasOngoingItems ? 0.5 : 1 }}>
                <TodoGroupCard 
                  list={item} 
                  onToggle={handleTodoToggle} 
                  onDelete={handleTodoDelete} 
                  onEdit={(id) => router.push({ pathname: '/add-edit', params: { toDoId: id } })}
                  isUpcoming={section.isUpcoming}
                  onAllCompleted={triggerConfetti}
                />
              </View>
            );
          }
          
          const reminder = item as Reminder;
          const reminderHistory = history.filter(h => h.id === reminder.id);
          const completions = reminderHistory.length;
          const daysActive = Math.ceil((Date.now() - (reminder.startDate || reminder.createdAt)) / (1000 * 60 * 60 * 24));

          return (
            <View style={section.isUpcoming && { opacity: hasOngoingItems ? 0.5 : 1 }}>
              <Card
                reminder={reminder}
                completions={completions}
                daysActive={daysActive}
                onEdit={handleEdit}
                onDelete={handleDeletePress}
                onComplete={handleComplete}
                onSnooze={handleSnooze}
                onTriggerConfetti={triggerConfetti}
              />
            </View>
          );
        }}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 160 }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={accentColor}
          />
        }
        ListEmptyComponent={
          !refreshing && reminders.length === 0 ? (
            <EmptyState onAdd={() => router.push("/add-edit")} />
          ) : null
        }
      />


      <ConfirmDialog
        visible={!!deleteId}
        title="Delete Reminder?"
        message="This will cancel all upcoming notifications for this reminder."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  circlePillsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
    gap: 6,
    width: "100%",
  },
  circlePill: {
    flex: 1,
    maxWidth: 74,
    aspectRatio: 1,
    borderRadius: Radius.pill,
    justifyContent: "center",
    alignItems: "center",
    padding: 2,
  },
  circlePillCount: {
    fontSize: 16,
    fontFamily: Fonts.extraBold,
    color: "#000000",
    lineHeight: 18,
    marginTop: 1,
  },
  circlePillLabel: {
    fontSize: 9,
    fontFamily: Fonts.bold,
    color: "rgba(0,0,0,0.65)",
  },
  tilesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  tileCard: {
    width: "48.5%",
    borderRadius: Radius.xl,
    padding: Spacing.md,
    alignItems: "flex-start",
    justifyContent: "space-between",
    minHeight: 92,
  },
  tileCount: {
    fontSize: 26,
    fontFamily: Fonts.extraBold,
    color: "#000000",
    marginTop: 4,
  },
  tileLabel: {
    fontSize: 12,
    fontFamily: Fonts.bold,
    color: "rgba(0,0,0,0.65)",
  },
  ringPill: {
    flex: 1,
    maxWidth: 74,
    aspectRatio: 1,
    borderRadius: Radius.pill,
    borderWidth: 2,
    backgroundColor: Colors.surface,
    justifyContent: "center",
    alignItems: "center",
    padding: 2,
  },
  ringPillCount: {
    fontSize: 16,
    fontFamily: Fonts.extraBold,
    lineHeight: 18,
    marginTop: 1,
  },
  ringPillLabel: {
    fontSize: 9,
    fontFamily: Fonts.bold,
  },
  dashboardRowWrap: {
    width: "100%",
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  glassBar: {
    flexDirection: "row",
    alignSelf: "stretch",
    backgroundColor: Colors.surfaceRaised,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    overflow: "hidden",
  },
  glassBarItem: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  glassBarDivider: {
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  glassBarDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginBottom: 2,
  },
  glassBarCount: {
    fontSize: 16,
    fontFamily: Fonts.extraBold,
    color: Colors.textPrimary,
  },
  glassBarLabel: {
    fontSize: 10,
    fontFamily: Fonts.medium,
    color: Colors.textSecondary,
  },
  slimChipsRow: {
    flexDirection: "row",
    alignSelf: "stretch",
    flexWrap: "nowrap",
    gap: 6,
  },
  slimChip: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingHorizontal: 4,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  slimChipText: {
    fontSize: 10,
    fontFamily: Fonts.extraBold,
    color: "#000000",
  },
  listContent: {
    paddingBottom: 120, // Space for floating custom tab bar
  },
  upcomingSection: {
    marginTop: Spacing.massive,
    paddingTop: Spacing.xl,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingBottom: Spacing.huge,
  },
  tooltipWrapper: {
    alignItems: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
    zIndex: 10,
  },
  tooltipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceRaised,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.sm,
    ...Shadows.md,
  },
  tooltipText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontFamily: Fonts.medium,
  },
  tooltipClose: {
    marginLeft: Spacing.xs,
    padding: 2,
  },
  tooltipArrow: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -1,
  },
  categoriesContainer: {
    flexDirection: "row",
    gap: Spacing.md,
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
  },
  rightColumn: {
    flex: 1.4,
    gap: Spacing.md,
  },
  fullWidthRow: {
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
  },
});
