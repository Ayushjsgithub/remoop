import { Colors } from "@/constants/theme";
import { 
  requestPermissions, 
  MARK_DONE_ACTION, 
  SNOOZE_1H_ACTION, 
  snoozeReminder 
} from "@/utils/notifications";
import { completeReminderInStorage, loadReminders } from "@/utils/storage";
import { isProfileSetup } from "@/utils/profileStorage";
import * as Notifications from 'expo-notifications';
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
  DMSans_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/dm-sans";
import { DarkTheme, ThemeProvider } from "@react-navigation/native";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState, useRef, createContext, useContext } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { ProfileProvider } from "@/context/ProfileContext";
import { ThemeColorProvider } from "@/context/ThemeColorContext";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Toast, ToastHandle } from "@/components/remoop/Toast";

// Global Toast Context
const ToastContext = createContext<{
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}>({ showToast: () => {} });

export const useToast = () => useContext(ToastContext);

export default function RootLayout() {
  const router = useRouter();
  const [setupLoading, setSetupLoading] = useState(true);
  const toastRef = useRef<ToastHandle>(null);

  const [fontsLoaded] = useFonts({
    DM_Sans_400Regular: DMSans_400Regular,
    DM_Sans_500Medium: DMSans_500Medium,
    DM_Sans_700Bold: DMSans_700Bold,
    DM_Sans_800ExtraBold: DMSans_800ExtraBold,
  });

  useEffect(() => {
    async function prepare() {
      await requestPermissions();
      const setup = await isProfileSetup();
      if (!setup) {
        setTimeout(() => {
          router.replace("/welcome");
        }, 100);
      }
      setSetupLoading(false);
    }
    prepare();

    // Foreground Notification Listener (for when user taps the notification body itself)
    const subscription = Notifications.addNotificationResponseReceivedListener(async response => {
      const { actionIdentifier, notification } = response;
      const reminderId = notification.request.content.data?.reminderId as string;

      if (!reminderId) return;

      // Automatically dismiss the notification from the system tray if tapped directly
      await Notifications.dismissNotificationAsync(notification.request.identifier);

      if (actionIdentifier === MARK_DONE_ACTION) {
        await completeReminderInStorage(reminderId);
        showToast('Reminder marked as done! ✨');
      } else if (actionIdentifier === SNOOZE_1H_ACTION) {
        const reminders = await loadReminders();
        const reminder = reminders.find(r => r.id === reminderId);
        if (reminder) {
          await snoozeReminder(reminderId, reminder.title);
          showToast('Snoozed for 1 hour ⏰');
        }
      } else if (actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) {
        // Just opened the app from the notification body
        // We could deep link here if needed
      }
    });

    return () => subscription.remove();
  }, [router]);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    toastRef.current?.show(message, type);
  };

  if (setupLoading || !fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: Colors.background,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" color={Colors.pastelMint} />
      </View>
    );
  }

  return (
    <ProfileProvider>
      <ThemeColorProvider>
        <ToastContext.Provider value={{ showToast }}>
          <ThemeProvider value={DarkTheme}>
            <GestureHandlerRootView style={styles.container}>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: {
                    backgroundColor: Colors.background,
                  },
                }}
              >
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="welcome" />
                <Stack.Screen name="profile-setup" />
                <Stack.Screen
                  name="add-edit"
                  options={{
                    presentation: "modal",
                    headerShown: true,
                    title: "New Reminder",
                    headerStyle: {
                      backgroundColor: Colors.background,
                    },
                    headerTitleStyle: {
                      fontFamily: "DM_Sans_700Bold",
                      fontSize: 18,
                    },
                    headerTintColor: Colors.white,
                    headerShadowVisible: false,
                  }}
                />
              </Stack>
              <StatusBar style="light" />
              <Toast ref={toastRef} />
            </GestureHandlerRootView>
          </ThemeProvider>
        </ToastContext.Provider>
      </ThemeColorProvider>
    </ProfileProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
