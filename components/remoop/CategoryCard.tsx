import React from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  ViewStyle, 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Fonts, Radius, Spacing, Shadows } from '@/constants/theme';
import { hexToRgba } from '@/utils/colorUtils';
import { useHaptics } from '@/hooks/useHaptics';

interface CategoryCardProps {
  title: string;
  count: number;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  onPress?: () => void;
  style?: ViewStyle;
  variant?: 'large' | 'small';
  label?: string;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({ 
  title, 
  count, 
  icon, 
  color, 
  onPress,
  style,
  variant = 'large',
  label = 'Reminder'
}) => {
  const { impact } = useHaptics();

  const handlePress = () => {
    impact('light');
    onPress?.();
  };

  const isSmall = variant === 'small';

  return (
    <TouchableOpacity 
      activeOpacity={0.9} 
      onPress={handlePress}
      style={[
        styles.container, 
        isSmall ? styles.containerSmall : styles.containerLarge,
        { backgroundColor: color },
        style
      ]}
    >
      <View style={[styles.content, isSmall && styles.contentSmall]}>
        <View style={[styles.iconContainer, isSmall && styles.iconContainerSmall]}>
          <Ionicons name={icon} size={isSmall ? 20 : 40} color="#000000" />
        </View>
        
        <View style={[styles.textContainer, isSmall && styles.textContainerSmall]}>
          <Text 
            style={[styles.title, isSmall && styles.titleSmall]} 
            numberOfLines={1}
            adjustsFontSizeToFit={true}
            minimumFontScale={0.7}
          >
            {title}
          </Text>
          <Text 
            style={[styles.count, isSmall && styles.countSmall]}
            numberOfLines={1}
            adjustsFontSizeToFit={true}
            minimumFontScale={0.7}
          >
            {count} {count === 1 ? label : `${label}s`}
          </Text>
        </View>
      </View>
      
      {/* Subtle bottom glow effect */}
      <View style={[styles.glow, { backgroundColor: hexToRgba(color, 0.4) }]} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.xxl,
    padding: Spacing.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  containerLarge: {
    flex: 1,
    minHeight: 170,
    alignItems: 'center',
    justifyContent: 'center',
  },
  containerSmall: {
    flex: 1,
    height: 80,
    paddingHorizontal: Spacing.md,
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  contentSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    width: '100%',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  iconContainerSmall: {
    width: 32,
    height: 32,
  },
  textContainer: {
    alignItems: 'center',
  },
  textContainerSmall: {
    alignItems: 'flex-start',
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontFamily: Fonts.extraBold,
    color: '#000000',
    marginBottom: 2,
    textAlign: 'center',
  },
  titleSmall: {
    fontSize: 14,
    fontFamily: Fonts.extraBold,
    color: '#000000',
    textAlign: 'left',
  },
  count: {
    fontSize: 12,
    fontFamily: Fonts.medium,
    color: 'rgba(0, 0, 0, 0.6)',
    textAlign: 'center',
  },
  countSmall: {
    fontSize: 11,
    fontFamily: Fonts.medium,
    color: 'rgba(0, 0, 0, 0.6)',
    textAlign: 'left',
  },
  glow: {
    position: 'absolute',
    bottom: -20,
    left: 20,
    right: 20,
    height: 40,
    borderRadius: 20,
    opacity: 0.5,
    transform: [{ scale: 1.5 }],
    zIndex: -1,
  }
});
