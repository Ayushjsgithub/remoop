import * as Haptics from 'expo-haptics';
import { useProfile } from '@/context/ProfileContext';

export const useHaptics = () => {
  const { profile } = useProfile();
  
  // Default to true if profile is loading or the setting is missing
  const isEnabled = profile?.hapticsEnabled ?? true;

  const selection = async () => {
    if (isEnabled) {
      await Haptics.selectionAsync();
    }
  };

  const impact = async (style: 'light' | 'medium' | 'heavy' = 'medium') => {
    if (isEnabled) {
      const hapticStyle = {
        light: Haptics.ImpactFeedbackStyle.Light,
        medium: Haptics.ImpactFeedbackStyle.Medium,
        heavy: Haptics.ImpactFeedbackStyle.Heavy,
      }[style];
      await Haptics.impactAsync(hapticStyle);
    }
  };

  const notification = async (type: 'success' | 'warning' | 'error' = 'success') => {
    if (isEnabled) {
      const hapticType = {
        success: Haptics.NotificationFeedbackType.Success,
        warning: Haptics.NotificationFeedbackType.Warning,
        error: Haptics.NotificationFeedbackType.Error,
      }[type];
      await Haptics.notificationAsync(hapticType);
    }
  };

  return {
    selection,
    impact,
    notification,
    isEnabled
  };
};
