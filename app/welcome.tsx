import { Button } from "@/components/remoop/Button";
import { Colors, Fonts, Radius, Spacing } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleStart = () => {
    router.replace("/profile-setup");
  };

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <StatusBar style="light" />
      <View style={styles.content}>
        <View style={styles.logoContainer}>
          <View style={styles.titleStack}>
            <Text style={[styles.appName, styles.titleShadow]}>remoop</Text>
            <Text style={styles.appName}>remoop</Text>
          </View>
          <Text style={styles.tagline}>Stay on top of what matters</Text>
        </View>

        <View style={styles.features}>
          <View style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <Ionicons
                name="repeat-outline"
                size={24}
                color={Colors.pastelSky}
              />
            </View>
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>Smart Recurring</Text>
              <Text style={styles.featureDescription}>
                Set it once, never forget again. Reminders pop at your preferred
                interval.
              </Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <Ionicons
                name="calendar-outline"
                size={24}
                color={Colors.pastelLavender}
              />
            </View>
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>Clean Calendar</Text>
              <Text style={styles.featureDescription}>
                Visualize your month and backdate entries with a single tap.
              </Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <Ionicons
                name="shield-checkmark-outline"
                size={24}
                color={Colors.pastelPeach}
              />
            </View>
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>Privacy First</Text>
              <Text style={styles.featureDescription}>
                No accounts, no tracking. Your data stays on your device.
              </Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <Ionicons name="time-outline" size={24} color={Colors.brand} />
            </View>
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>Always Precise</Text>
              <Text style={styles.featureDescription}>
                Nudge yourself at the perfect time with Morning, Noon or Night
                presets.
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <Button
            title="Get Started"
            onPress={handleStart}
            style={styles.button}
            textStyle={styles.buttonText}
          />
          <Text style={styles.footerNote}>
            Set up your profile in the next step.
          </Text>
          <Text style={styles.madeWithLove}>made with ❤️ by Jumbo</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.huge,
    justifyContent: "space-between",
    paddingVertical: Spacing.huge,
  },
  logoContainer: {
    alignItems: "center",
    marginTop: Spacing.massive,
  },
  logoIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.surface,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  appName: {
    fontSize: 48,
    fontFamily: Fonts.extraBold,
    color: Colors.textPrimary,
    letterSpacing: -2,
    marginTop: -10,
  },
  logoText: {
    fontSize: 60,
    fontFamily: Fonts.extraBold,
    includeFontPadding: false,
    textAlign: "center",
  },
  tagline: {
    fontSize: 16,
    fontFamily: Fonts.medium,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  features: {
    gap: Spacing.xl,
    marginVertical: Spacing.huge,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.lg,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceRaised,
    justifyContent: "center",
    alignItems: "center",
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 18,
    fontFamily: Fonts.bold,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  featureDescription: {
    fontSize: 14,
    fontFamily: Fonts.regular,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  footer: {
    width: "100%",
    alignItems: "center",
    gap: Spacing.md,
  },
  button: {
    width: "100%",
    height: 58,
    backgroundColor: Colors.brand,
    borderRadius: Radius.pill,
  },
  buttonText: {
    color: "#000",
    fontSize: 18,
    fontFamily: Fonts.bold,
  },
  footerNote: {
    fontSize: 12,
    fontFamily: Fonts.regular,
    color: Colors.textMuted,
  },
  madeWithLove: {
    fontSize: 10,
    fontFamily: Fonts.medium,
    color: Colors.textMuted,
    opacity: 0.6,
    marginTop: Spacing.sm,
    textTransform: "lowercase",
  },
  titleStack: {
    paddingVertical: Spacing.sm,
    position: "relative",
  },
  titleShadow: {
    position: "absolute",
    top: 3,
    left: 3,
    color: Colors.brand,
    opacity: 0.6,
  },
});
