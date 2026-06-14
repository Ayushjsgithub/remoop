import React, { useEffect, forwardRef, useImperativeHandle, useState } from 'react';
import { StyleSheet, Text, View, Platform } from 'react-native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  withTiming, 
  runOnJS 
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import { useAccentColor } from '@/context/ThemeColorContext';
import { hexToRgba } from '@/utils/colorUtils';

export interface ToastHandle {
  show: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export const Toast = forwardRef<ToastHandle>((_, ref) => {
  const { accentColor } = useAccentColor();
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [type, setType] = useState<'success' | 'info' | 'error'>('success');
  
  const translateY = useSharedValue(100);
  const opacity = useSharedValue(0);
  const [timeoutId, setTimeoutId] = useState<any>(null);

  useImperativeHandle(ref, () => ({
    show: (msg, t = 'success') => {
      // Clear any existing timeout to reset duration for new message
      if (timeoutId) clearTimeout(timeoutId);

      setMessage(msg);
      setType(t);
      setVisible(true);
      
      opacity.value = withTiming(1, { duration: 200 });
      translateY.value = withSpring(0, { damping: 15, stiffness: 120 });

      // Longer duration for success/celebration messages
      const duration = t === 'success' ? 4000 : 2500;

      const tid = setTimeout(() => {
        hide();
      }, duration);
      setTimeoutId(tid);
    }
  }));

  const hide = () => {
    opacity.value = withTiming(0, { duration: 300 });
    translateY.value = withTiming(100, { duration: 300 }, (finished) => {
      if (finished) {
        runOnJS(setVisible)(false);
        runOnJS(setTimeoutId)(null);
      }
    });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  if (!visible) return null;

  const getIcon = () => {
    switch (type) {
      case 'success': return 'checkmark-circle';
      case 'error': return 'alert-circle';
      default: return 'notifications';
    }
  };

  const getColor = () => {
    switch (type) {
      case 'success': return accentColor;
      case 'error': return Colors.danger;
      default: return Colors.textPrimary;
    }
  };

  const activeColor = getColor();

  return (
    <View style={styles.outerContainer} pointerEvents="none">
      <Animated.View style={[
        styles.container, 
        animatedStyle,
        { 
          backgroundColor: hexToRgba(activeColor, 0.15),
          borderColor: hexToRgba(activeColor, 0.3),
          shadowColor: activeColor,
        }
      ]}>
        <View style={[styles.iconContainer, { backgroundColor: hexToRgba(activeColor, 0.2) }]}>
          <Ionicons name={getIcon()} size={20} color={activeColor} />
        </View>
        <Text style={[styles.text, { color: activeColor }]}>{message}</Text>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  outerContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 110 : 90,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    maxWidth: '90%',
    // Glass effect
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  text: {
    fontSize: 14,
    fontFamily: Fonts.bold,
  },
});
