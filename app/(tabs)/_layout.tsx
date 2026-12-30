import { Colors, Radius, Shadows } from "@/constants/theme";
import { useAccentColor } from "@/context/ThemeColorContext";
import { useProfile } from "@/context/ProfileContext";
import { Ionicons } from "@expo/vector-icons";
import { Tabs, useRouter } from "expo-router";
import React from "react";
import { Image, Platform, StyleSheet, View } from "react-native";
import { useHaptics } from "@/hooks/useHaptics";

import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function TabLayout() {
  const router = useRouter();
  const { accentColor } = useAccentColor();
  const { profile } = useProfile();
  const { impact } = useHaptics();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: accentColor,
          tabBarInactiveTintColor: Colors.textMuted,
          tabBarStyle: [styles.tabBar, {
            bottom: Platform.OS === "ios" ? 24 : Math.max(16, insets.bottom + 16)
          }],
          tabBarLabelStyle: styles.tabBarLabel,
          headerShown: false,
        }}
        screenListeners={{
          tabPress: () => {
            impact('light');
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            tabBarIcon: ({ color, focused }) => (
              <View style={focused ? Shadows.glow(accentColor) : null}>
                <Ionicons
                  name={focused ? "home" : "home-outline"}
                  size={22}
                  color={color}
                />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="add-placeholder"
          options={{
            title: "Add",
            tabBarIcon: ({ color, focused }) => (
              <View style={focused ? Shadows.glow(accentColor) : null}>
                <Ionicons
                  name={focused ? "add-circle" : "add-circle-outline"}
                  size={26}
                  color={color}
                />
              </View>
            ),
          }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              router.push("/add-edit");
            },
          }}
        />
        <Tabs.Screen
          name="explore"
          options={{
            title: "Calendar",
            tabBarIcon: ({ color, focused }) => (
              <View style={focused ? Shadows.glow(accentColor) : null}>
                <Ionicons
                  name={focused ? "calendar" : "calendar-outline"}
                  size={22}
                  color={color}
                />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: "Profile",
            tabBarIcon: ({ color, focused }) => (
              <View
                style={[
                  styles.avatarIconWrapper,
                  focused ? Shadows.glow(accentColor) : null,
                ]}
              >
                <View style={styles.avatarIconContainer}>
                  {profile?.avatarUri ? (
                    <Image
                      source={{ uri: profile.avatarUri }}
                      style={[
                        styles.avatarIcon,
                        focused ? { opacity: 1 } : { opacity: 0.7 },
                      ]}
                    />
                  ) : (
                    <Ionicons
                      name={focused ? "person-circle" : "person-circle-outline"}
                      size={24}
                      color={color}
                    />
                  )}
                </View>
              </View>
            ),
          }}
        />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  tabBar: {
    position: "absolute",
    bottom: Platform.OS === "ios" ? 24 : 16,
    left: 0,
    right: 0,
    marginHorizontal: 28,
    paddingHorizontal: 12,
    backgroundColor: "rgba(13, 13, 13, 0.95)",
    borderRadius: Radius.xxl,
    height: Platform.OS === "ios" ? 80 : 64,
    paddingBottom: Platform.OS === "ios" ? 20 : 8,
    paddingTop: 8,
    borderTopWidth: 0,
    // Floating effect
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
    elevation: 20,
    overflow: "hidden",
  },
  tabBarLabel: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 10,
    marginBottom: Platform.OS === "ios" ? 0 : 4,
  },
  avatarIconWrapper: {
    width: 28,
    height: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 6,
  },
  avatarIconContainer: {
    width: 26,
    height: 26,
    borderRadius: 13,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarIcon: {
    width: "100%",
    height: "100%",
  },
});
