import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  StyleSheet, 
  TextInputProps,
  ViewStyle
} from 'react-native';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import { useAccentColor } from '@/context/ThemeColorContext';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
}

export const Input: React.FC<InputProps> = ({ 
  label, 
  error, 
  containerStyle, 
  ...props 
}) => {
  const { accentColor } = useAccentColor();
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[
        styles.inputContainer,
        isFocused ? { borderColor: accentColor } : null,
        error ? styles.inputError : null,
        props.multiline ? styles.multilineContainer : null
      ]}>
        <TextInput
          style={[
            styles.input,
            props.multiline ? styles.multilineInput : null
          ]}
          onFocus={(e) => {
            setIsFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            props.onBlur?.(e);
          }}
          placeholderTextColor={Colors.textMuted}
          selectionColor={accentColor}
          {...props}
        />
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.xl,
    width: '100%',
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontFamily: Fonts.medium,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  inputContainer: {
    backgroundColor: Colors.surfaceRaised,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    height: 56,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  inputFocused: {
    borderColor: Colors.pastelMint,
  },
  multilineContainer: {
    height: 120,
    paddingVertical: Spacing.md,
    alignItems: 'flex-start',
  },
  input: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontFamily: Fonts.regular,
    width: '100%',
  },
  multilineInput: {
    height: '100%',
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: Colors.danger,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 12,
    marginTop: Spacing.xs,
    marginLeft: Spacing.xs,
    fontFamily: Fonts.regular,
  },
});
