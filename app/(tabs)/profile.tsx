import { Button } from "@/components/remoop/Button";
import { CarbonFiberBackground } from "@/components/remoop/Card";
import { ConfirmDialog } from "@/components/remoop/ConfirmDialog";
import { Input } from "@/components/remoop/Input";
import { Colors, Fonts, Radius, Spacing } from "@/constants/theme";
import { useProfile } from "@/context/ProfileContext";
import { useAccentColor } from "@/context/ThemeColorContext";
import { useHaptics } from "@/hooks/useHaptics";
import { hexToRgba } from "@/utils/colorUtils";
import { formatInterval } from "@/utils/date";
import { testLocalNotification } from "@/utils/notifications";
import {
  clearHistory,
  exportData,
  importData,
  loadHistory,
  rescheduleAllNotifications,
  seedData,
} from "@/utils/storage";
import { UserProfile, DashboardLayout } from "@/utils/types";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import React, { useEffect, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ColorPicker from "react-native-wheel-color-picker";
import { useToast } from "../_layout";

const COLOR_OPTIONS = [
  { name: "Mint", value: Colors.palette.green },
  { name: "Peach", value: Colors.palette.orange },
  { name: "Sky", value: Colors.palette.blue },
  { name: "Pink", value: Colors.palette.pink },
  { name: "Lavender", value: Colors.palette.purple },
  { name: "Cream", value: Colors.palette.yellow },
  { name: "Cyan", value: Colors.palette.cyan },
  { name: "Red", value: Colors.palette.red },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { setAccentColor } = useAccentColor();
  const { showToast } = useToast();
  const { profile, updateProfile, refreshProfile } = useProfile();
  const { impact } = useHaptics();

  const [name, setName] = useState("");
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [fabColor, setFabColor] = useState(Colors.palette.green);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [strongRingsEnabled, setStrongRingsEnabled] = useState(false);
  const [ringMode, setRingMode] = useState<'pulse' | 'long'>('pulse');
  const [dashboardLayout, setDashboardLayout] = useState<DashboardLayout>('circles');
  const [showHomePills, setShowHomePills] = useState(true);
  const [loading, setLoading] = useState(false);
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [importJson, setImportJson] = useState("");
  const [customColorModalVisible, setCustomColorModalVisible] = useState(false);
  const [customColorHex, setCustomColorHex] = useState("");
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [errorConfig, setErrorConfig] = useState({ title: "", message: "" });
  const [history, setHistory] = useState<any[]>([]);

  const loadHistoryData = async () => {
    const data = await loadHistory();
    setHistory(data);
  };

  const showError = (title: string, message: string) => {
    setErrorConfig({ title, message });
    setErrorModalVisible(true);
  };

  useEffect(() => {
    if (profile) {
      setName(profile.name || "");
      setAvatarUri(profile.avatarUri || null);
      setFabColor(profile.fabColor || Colors.palette.green);
      setHapticsEnabled(profile.hapticsEnabled !== false);
      setStrongRingsEnabled(profile.strongRingsEnabled === true);
      setRingMode(profile.ringMode || 'pulse');
      setDashboardLayout(profile.dashboardLayout || 'circles');
      setShowHomePills(profile.showHomePills !== false);
    }
    loadHistoryData();
  }, [profile]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const persistProfilePatch = async (patch: Partial<UserProfile>, reschedule = false) => {
    try {
      const nextProfile: UserProfile = {
        name: name.trim() || profile?.name || 'Friend',
        avatarUri,
        fabColor,
        setupComplete: true,
        hapticsEnabled,
        strongRingsEnabled,
        ringMode,
        dashboardLayout,
        showHomePills,
        ...patch,
      };
      await updateProfile(nextProfile);
      if (reschedule) {
        await rescheduleAllNotifications();
      }
    } catch (e) {
      console.error('Auto-save failed:', e);
    }
  };

  const handleUpdate = async () => {
    if (!name.trim()) {
      showError("Required", "Please enter your name");
      return;
    }

    setLoading(true);
    const strongRingsChanged =
      profile?.strongRingsEnabled !== strongRingsEnabled ||
      (profile?.ringMode || 'pulse') !== ringMode;
    const newProfile: UserProfile = {
      name: name.trim(),
      avatarUri,
      fabColor,
      setupComplete: true,
      hapticsEnabled,
      strongRingsEnabled,
      ringMode,
      dashboardLayout,
      showHomePills,
    };

    try {
      await updateProfile(newProfile);
      setAccentColor(fabColor);

      if (strongRingsChanged) {
        await rescheduleAllNotifications();
      }

      showToast("Profile updated!");
    } catch (e) {
      showError("Error", "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const data = await exportData();
      await Share.share({
        message: data,
        title: "Remoop Data Export",
      });
    } catch (error) {
      showError("Error", "Failed to export data");
    }
  };

  const handleImport = async () => {
    if (!importJson.trim()) {
      showError("Error", "Please paste the JSON data");
      return;
    }

    try {
      await importData(importJson);
      setImportModalVisible(false);
      setImportJson("");
      await refreshProfile();
      showError("Success", "Data imported successfully");
    } catch (error) {
      showError("Error", "Invalid data format");
    }
  };

  const handleSeedData = async () => {
    try {
      setLoading(true);
      await seedData();
      await refreshProfile();
      await loadHistoryData();
      showToast("Test data seeded! 🚀");
    } catch (e) {
      showError("Error", "Failed to seed test data");
    } finally {
      setLoading(false);
    }
  };

  const handleTestNotification = async () => {
    try {
      const { status } = await Notifications.getPermissionsAsync();
      if (status !== "granted") {
        const { status: newStatus } =
          await Notifications.requestPermissionsAsync();
        if (newStatus !== "granted") {
          showError(
            "Permissions Required",
            "Please enable notifications in your device settings.",
          );
          return;
        }
      }

      await testLocalNotification();
      showToast("Test alert scheduled for in 3s! 🕒", "info");
    } catch (e) {
      console.error(e);
      showError("Error", "Failed to schedule test notification.");
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + Spacing.huge },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Your Profile</Text>
          <Text style={styles.subtitle}>Customize your Remoop experience</Text>
        </View>

        <TouchableOpacity
          onPress={pickImage}
          style={[styles.avatarContainer, { borderColor: fabColor }]}
        >
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarPlaceholderText}>Add Photo</Text>
            </View>
          )}
          <View style={[styles.editBadge, { backgroundColor: fabColor }]}>
            <Text style={styles.editBadgeText}>+</Text>
          </View>
        </TouchableOpacity>

        <Input
          label="Your Name"
          placeholder="e.g. jumbo"
          value={name}
          onChangeText={setName}
          containerStyle={styles.input}
        />

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Theme Color</Text>
          <View style={styles.colorGrid}>
            {COLOR_OPTIONS.map((option) => {
              const isActive = fabColor === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  onPress={() => setFabColor(option.value)}
                  style={[
                    styles.colorChip,
                    isActive
                      ? {
                          borderColor: option.value,
                          backgroundColor: "rgba(255,255,255,0.05)",
                        }
                      : null,
                  ]}
                >
                  <View
                    style={[styles.colorDot, { backgroundColor: option.value }]}
                  />
                  <Text
                    style={[
                      styles.colorName,
                      isActive ? { color: Colors.textPrimary } : null,
                    ]}
                  >
                    {option.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              onPress={() => {
                setCustomColorHex(fabColor);
                setCustomColorModalVisible(true);
              }}
              style={[
                styles.colorChip,
                !COLOR_OPTIONS.find((o) => o.value === fabColor)
                  ? {
                      borderColor: fabColor,
                      backgroundColor: "rgba(255,255,255,0.05)",
                    }
                  : null,
              ]}
            >
              <View
                style={[
                  styles.colorDot,
                  {
                    backgroundColor: !COLOR_OPTIONS.find(
                      (o) => o.value === fabColor,
                    )
                      ? fabColor
                      : Colors.textMuted,
                  },
                ]}
              />
              <Text
                style={[
                  styles.colorName,
                  !COLOR_OPTIONS.find((o) => o.value === fabColor)
                    ? { color: Colors.textPrimary }
                    : null,
                ]}
              >
                Custom
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Tools & Data</Text>

          <View style={styles.hapticsRow}>
            <CarbonFiberBackground />
            <View style={{ flex: 1, marginRight: Spacing.sm }}>
              <Text style={styles.hapticsTitle}>Haptic Feedback</Text>
              <Text style={styles.hapticsSubtitle}>
                Vibrate on interactions
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                const next = !hapticsEnabled;
                impact("light");
                setHapticsEnabled(next);
                persistProfilePatch({ hapticsEnabled: next });
              }}
              style={[
                styles.toggleContainer,
                hapticsEnabled
                  ? { backgroundColor: fabColor }
                  : { backgroundColor: Colors.surfaceRaised },
              ]}
            >
              <View
                style={[
                  styles.toggleThumb,
                  hapticsEnabled
                    ? {
                        transform: [{ translateX: 20 }],
                        backgroundColor: "#000",
                      }
                    : {
                        transform: [{ translateX: 0 }],
                        backgroundColor: Colors.textMuted,
                      },
                ]}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.hapticsRow}>
            <CarbonFiberBackground />
            <View style={{ flex: 1, marginRight: Spacing.sm }}>
              <Text style={styles.hapticsTitle}>Rings</Text>
              <Text style={styles.hapticsSubtitle}>Alerts & notifications</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                const next = !strongRingsEnabled;
                impact("light");
                setStrongRingsEnabled(next);
                persistProfilePatch({ strongRingsEnabled: next }, true);
              }}
              style={[
                styles.toggleContainer,
                strongRingsEnabled
                  ? { backgroundColor: fabColor }
                  : { backgroundColor: Colors.surfaceRaised },
              ]}
            >
              <View
                style={[
                  styles.toggleThumb,
                  strongRingsEnabled
                    ? {
                        transform: [{ translateX: 20 }],
                        backgroundColor: "#000",
                      }
                    : {
                        transform: [{ translateX: 0 }],
                        backgroundColor: Colors.textMuted,
                      },
                ]}
              />
            </TouchableOpacity>
          </View>

          {strongRingsEnabled && (
            <View style={styles.ringModeRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  impact("light");
                  setRingMode('pulse');
                  persistProfilePatch({ ringMode: 'pulse' }, true);
                }}
                style={[
                  styles.ringModeChip,
                  ringMode === 'pulse' && {
                    borderColor: fabColor,
                    backgroundColor: hexToRgba(fabColor, 0.14),
                  },
                ]}
              >
                <Ionicons
                  name="pulse-outline"
                  size={16}
                  color={ringMode === 'pulse' ? fabColor : Colors.textSecondary}
                />
                <Text
                  style={[
                    styles.ringModeText,
                    ringMode === 'pulse' && { color: fabColor },
                  ]}
                >
                  Pulse Notification
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  impact("light");
                  setRingMode('long');
                  persistProfilePatch({ ringMode: 'long' }, true);
                }}
                style={[
                  styles.ringModeChip,
                  ringMode === 'long' && {
                    borderColor: fabColor,
                    backgroundColor: hexToRgba(fabColor, 0.14),
                  },
                ]}
              >
                <Ionicons
                  name="alarm-outline"
                  size={16}
                  color={ringMode === 'long' ? fabColor : Colors.textSecondary}
                />
                <Text
                  style={[
                    styles.ringModeText,
                    ringMode === 'long' && { color: fabColor },
                  ]}
                >
                  Long Alarm
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.section}>
            <View style={styles.hapticsRow}>
              <CarbonFiberBackground />
              <View style={{ flex: 1, marginRight: Spacing.sm }}>
                <Text style={styles.hapticsTitle}>Home Pills</Text>
                <Text style={styles.hapticsSubtitle}>Show summary pills on Home</Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  const next = !showHomePills;
                  impact("light");
                  setShowHomePills(next);
                  persistProfilePatch({ showHomePills: next });
                }}
                style={[
                  styles.toggleContainer,
                  showHomePills
                    ? { backgroundColor: fabColor }
                    : { backgroundColor: Colors.surfaceRaised },
                ]}
              >
                <View
                  style={[
                    styles.toggleThumb,
                    showHomePills
                      ? {
                          transform: [{ translateX: 20 }],
                          backgroundColor: "#000",
                        }
                      : {
                          transform: [{ translateX: 0 }],
                          backgroundColor: Colors.textMuted,
                        },
                  ]}
                />
              </TouchableOpacity>
            </View>
            {showHomePills && (
              <View style={styles.layoutGrid}>
              {(
                [
                  { key: 'grid', label: 'Grid Cards', icon: 'grid-outline' },
                  { key: 'circles', label: 'Circle Pills', icon: 'ellipse-outline' },
                  { key: 'rings', label: 'Story Rings', icon: 'radio-button-off-outline' },
                  { key: 'bar', label: 'Glass Bar', icon: 'remove-outline' },
                  { key: 'chips', label: 'Slim Chips', icon: 'pricetags-outline' },
                ] as { key: DashboardLayout; label: string; icon: keyof typeof Ionicons.glyphMap }[]
              ).map((item) => {
                const active = dashboardLayout === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    activeOpacity={0.8}
                    onPress={() => {
                      impact("light");
                      setDashboardLayout(item.key);
                      persistProfilePatch({ dashboardLayout: item.key });
                    }}
                    style={[
                      styles.layoutChip,
                      active && {
                        borderColor: fabColor,
                        backgroundColor: hexToRgba(fabColor, 0.14),
                      },
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={15}
                      color={active ? fabColor : Colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.ringModeText,
                        active && { color: fabColor },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              </View>
            )}
          </View>

          <View style={styles.dataButtons}>
            <TouchableOpacity style={styles.dataButton} onPress={handleExport}>
              <Ionicons name="share-outline" size={20} color={fabColor} />
              <Text style={[styles.dataButtonText, { color: fabColor }]}>
                Export
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dataButton}
              onPress={() => setImportModalVisible(true)}
            >
              <Ionicons name="download-outline" size={20} color={fabColor} />
              <Text style={[styles.dataButtonText, { color: fabColor }]}>
                Import
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.dataHelp}>
            Backup your profile, reminders, and history to keep your data safe.
          </Text>
        </View>

        {history.length > 0 && (
          <View style={styles.section}>
            <View style={styles.historyHeader}>
              <Text style={styles.sectionLabel}>Recently Completed</Text>
              <TouchableOpacity
                onPress={async () => {
                  await clearHistory();
                  loadHistoryData();
                }}
              >
                <Text style={[styles.clearBtnText, { color: fabColor }]}>
                  Clear
                </Text>
              </TouchableOpacity>
            </View>
            <View style={styles.historyList}>
              {history.map((item, idx) => (
                <View key={idx} style={styles.historyItem}>
                  <View
                    style={[
                      styles.historyIcon,
                      { backgroundColor: hexToRgba(fabColor, 0.1) },
                    ]}
                  >
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={fabColor}
                    />
                  </View>
                  <View style={styles.historyInfo}>
                    <Text style={styles.historyTitle}>{item.title}</Text>
                    <Text style={styles.historyMeta}>
                      {formatInterval(item.intervalDays)} • Completed{" "}
                      {new Date(item.completedAt).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        <Button
          title="Save Changes"
          onPress={handleUpdate}
          loading={loading}
          style={[styles.button, { backgroundColor: fabColor }]}
          textStyle={{ color: "#000000" }}
        />

        <Text style={styles.versionText}>
          v{Constants.expoConfig?.version || '1.0.0'}
        </Text>
      </ScrollView>

      <ConfirmDialog
        visible={successModalVisible}
        title="Success!"
        message="Your profile has been updated successfully."
        onConfirm={() => setSuccessModalVisible(false)}
        onCancel={() => setSuccessModalVisible(false)}
        showCancel={false}
        confirmText="Great"
      />

      <ConfirmDialog
        visible={errorModalVisible}
        title={errorConfig.title}
        message={errorConfig.message}
        onConfirm={() => setErrorModalVisible(false)}
        onCancel={() => setErrorModalVisible(false)}
        showCancel={false}
        confirmText="Got it"
      />

      <Modal
        visible={importModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setImportModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Import Data</Text>
            <Text style={styles.modalSubtitle}>
              Paste your exported JSON data below:
            </Text>

            <TextInput
              multiline
              placeholder="Paste JSON here..."
              placeholderTextColor={Colors.textMuted}
              style={styles.jsonInput}
              value={importJson}
              onChangeText={setImportJson}
            />

            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => setImportModalVisible(false)}
                variant="secondary"
                style={styles.modalButton}
              />
              <Button
                title="Import"
                onPress={handleImport}
                style={[styles.modalButton, { backgroundColor: fabColor }]}
                textStyle={{ color: "#000" }}
              />
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={customColorModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCustomColorModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Custom Theme Color</Text>
            <Text style={styles.modalSubtitle}>
              Drag to pick the perfect color
            </Text>

            <View
              style={{ height: 260, width: "100%", marginBottom: Spacing.xl }}
            >
              <ColorPicker
                color={customColorHex}
                onColorChangeComplete={setCustomColorHex}
                thumbSize={30}
                sliderSize={20}
                noSnap={true}
                row={false}
              />
            </View>

            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => setCustomColorModalVisible(false)}
                variant="secondary"
                style={styles.modalButton}
              />
              <Button
                title="Apply"
                onPress={() => {
                  setFabColor(customColorHex);
                  setCustomColorModalVisible(false);
                }}
                style={[styles.modalButton, { backgroundColor: fabColor }]}
                textStyle={{ color: "#000" }}
              />
            </View>
          </View>
        </View>
      </Modal>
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
    paddingBottom: 120,
    alignItems: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: Spacing.huge,
  },
  title: {
    fontSize: 28,
    fontFamily: Fonts.extraBold,
    color: Colors.textPrimary,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    fontFamily: Fonts.regular,
    marginTop: Spacing.xs,
    textAlign: "center",
  },
  avatarContainer: {
    marginBottom: Spacing.huge,
    position: "relative",
    borderWidth: 2,
    borderRadius: 64,
    padding: 4,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  avatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.surfaceRaised,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: "dashed",
  },
  avatarPlaceholderText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontFamily: Fonts.medium,
  },
  editBadge: {
    position: "absolute",
    bottom: 5,
    right: 5,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: Colors.background,
    justifyContent: "center",
    alignItems: "center",
  },
  editBadgeText: {
    color: "#000",
    fontSize: 18,
    fontFamily: Fonts.bold,
  },
  input: {
    width: "100%",
    marginBottom: Spacing.xl,
  },
  section: {
    width: "100%",
    marginBottom: Spacing.huge,
  },
  sectionLabel: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontFamily: Fonts.medium,
    marginBottom: Spacing.md,
    marginLeft: Spacing.xs,
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  colorChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceRaised,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: Spacing.sm,
  },
  colorName: {
    fontSize: 14,
    fontFamily: Fonts.bold,
    color: Colors.textSecondary,
  },
  dataButtons: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  ringModeRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
    marginTop: -Spacing.xs,
  },
  layoutGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  layoutChip: {
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceRaised,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  ringModeChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceRaised,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  ringModeText: {
    fontSize: 12,
    fontFamily: Fonts.bold,
    color: Colors.textSecondary,
  },
  hapticsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
    overflow: "hidden",
  },
  hapticsTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontFamily: Fonts.bold,
  },
  hapticsSubtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontFamily: Fonts.regular,
  },
  rightActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  testButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  testButtonText: {
    fontSize: 12,
    fontFamily: Fonts.bold,
  },
  toggleContainer: {
    width: 48,
    height: 28,
    borderRadius: 14,
    padding: 4,
    justifyContent: "center",
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  dataButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surfaceRaised,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  dataButtonText: {
    fontSize: 14,
    fontFamily: Fonts.bold,
  },
  dataHelp: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: Spacing.sm,
    fontFamily: Fonts.regular,
    marginLeft: Spacing.xs,
  },
  button: {
    width: "100%",
    marginTop: Spacing.md,
  },
  versionText: {
    marginTop: Spacing.xl,
    color: Colors.textMuted,
    fontFamily: Fonts.medium,
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.xl,
  },
  modalContent: {
    width: "100%",
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: Fonts.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  modalSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
  },
  jsonInput: {
    width: "100%",
    height: 150,
    backgroundColor: Colors.surfaceRaised,
    borderRadius: Radius.md,
    padding: Spacing.md,
    color: Colors.textPrimary,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 12,
    textAlignVertical: "top",
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalActions: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  modalButton: {
    flex: 1,
  },
  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  clearBtnText: {
    fontSize: 12,
    fontFamily: Fonts.bold,
  },
  historyList: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
  },
  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    gap: Spacing.md,
  },
  historyIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  historyInfo: {
    flex: 1,
  },
  historyTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontFamily: Fonts.bold,
  },
  historyMeta: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
    fontFamily: Fonts.regular,
  },
});
