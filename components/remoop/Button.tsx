import React, { useRef } from 'react';
import { 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Animated, 
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  StyleProp
} from 'react-native';
import { useHaptics } from '@/hooks/useHaptics';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import { useAccentColor } from '@/context/ThemeColorContext';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export const Button: React.FC<ButtonProps> = ({ 
  title, 
  onPress, 
  variant = 'primary', 
  loading = false,
  disabled = false,
  style,
  textStyle
}) => {
  const { accentColor } = useAccentColor();
  const { impact } = useHaptics();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    if (loading || disabled) return;
    impact('light');
    onPress();
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'secondary':
        return {
          button: styles.secondaryButton,
          text: styles.secondaryText,
        };
      case 'danger':
        return {
          button: styles.dangerButton,
          text: styles.dangerText,
        };
      default:
        return {
          button: [styles.primaryButton, { backgroundColor: accentColor }],
          text: styles.primaryText,
        };
    }
  };

  const { button: variantButton, text: variantText } = getVariantStyles();

  // Extract background color from style if it exists to override variant button color
  const flattenedStyle = StyleSheet.flatten(style);
  const customBgColor = flattenedStyle?.backgroundColor;

  return (
    <Animated.View style={[
      { transform: [{ scale: scaleAnim }] }, 
      style,
      customBgColor ? { borderRadius: Radius.pill, overflow: 'hidden' } : null
    ]}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        disabled={disabled || loading}
        style={[
          styles.baseButton, 
          variantButton,
          customBgColor ? { backgroundColor: customBgColor } : null,
          (disabled || loading) && styles.disabledButton
        ]}
      >
        {loading ? (
          <ActivityIndicator color={variant === 'primary' ? '#000000' : accentColor} />
        ) : (
          <Text style={[styles.baseText, variantText, textStyle]}>
            {title}
          </Text>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  baseButton: {
    height: 56,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    flexDirection: 'row',
  },
  primaryButton: {
    backgroundColor: Colors.pastelMint,
  },
  secondaryButton: {
    backgroundColor: Colors.surfaceRaised,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  dangerButton: {
    backgroundColor: 'rgba(255, 107, 107, 0.12)',
    borderWidth: 1.5,
    borderColor: Colors.danger,
  },
  disabledButton: {
    opacity: 0.5,
  },
  baseText: {
    fontSize: 16,
    fontFamily: Fonts.bold,
  },
  primaryText: {
    color: '#000000',
  },
  secondaryText: {
    color: Colors.textSecondary,
  },
  dangerText: {
    color: Colors.danger,
  },
});
