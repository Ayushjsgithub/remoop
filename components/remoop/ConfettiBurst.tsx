import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withTiming, 
  withSequence,
  withSpring,
  Easing
} from 'react-native-reanimated';

interface ParticleProps {
  color: string;
  index: number;
}

const Particle: React.FC<ParticleProps> = ({ color, index }) => {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: color,
    opacity: opacity.value,
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { scale: scale.value }
    ],
  }));

  useEffect(() => {
    const angle = (Math.PI * 2 * index) / 12;
    const distance = 60 + Math.random() * 60;
    const destX = Math.cos(angle) * distance;
    const destY = Math.sin(angle) * distance;

    opacity.value = withSequence(
      withTiming(0.9, { duration: 50 }),
      withTiming(0, { duration: 1000, easing: Easing.out(Easing.quad) })
    );
    scale.value = withSequence(
      withSpring(1.5),
      withTiming(0.2, { duration: 1000 })
    );
    x.value = withTiming(destX, { duration: 1200, easing: Easing.out(Easing.exp) });
    y.value = withTiming(destY, { duration: 1200, easing: Easing.out(Easing.exp) });
  }, []);

  return <Animated.View style={animatedStyle} />;
};

interface ConfettiBurstProps {
  x: number;
  y: number;
  color: string;
}

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({ x, y, color }) => {
  return (
    <View style={[styles.container, { left: x, top: y }]}>
      {Array.from({ length: 14 }).map((_, i) => (
        <Particle key={i} index={i} color={color} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: 0,
    height: 0,
    zIndex: 999,
  },
});
