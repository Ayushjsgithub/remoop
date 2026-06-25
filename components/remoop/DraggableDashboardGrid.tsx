import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, runOnJS } from 'react-native-reanimated';
import { CategoryCard } from './CategoryCard';
import { Colors, Spacing } from '@/constants/theme';
import { useHaptics } from '@/hooks/useHaptics';
import { saveGridOrder } from '@/utils/storage';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const PADDING = Spacing.xl;
const GAP = Spacing.md;
const ROW_WIDTH = SCREEN_WIDTH - (PADDING * 2);

const LEFT_W = (ROW_WIDTH - GAP) * 0.416;
const RIGHT_W = ROW_WIDTH - GAP - LEFT_W;

// Fixed absolute coordinates for the 4 layout slots
const SLOTS = [
  { left: 0, top: 0, width: LEFT_W, height: 170, variant: 'large' as const }, // Slot 0 (Large)
  { left: LEFT_W + GAP, top: 0, width: RIGHT_W, height: 80, variant: 'small' as const }, // Slot 1 (Small Top)
  { left: LEFT_W + GAP, top: 80 + GAP, width: RIGHT_W, height: 80, variant: 'small' as const }, // Slot 2 (Small Bottom)
  { left: 0, top: 170 + GAP, width: ROW_WIDTH, height: 80, variant: 'small' as const }, // Slot 3 (Full Width)
];
const GRID_HEIGHT = 170 + GAP + 80;

interface DraggableItemProps {
  id: string;
  index: number;
  order: string[];
  setOrder: (order: string[]) => void;
  renderContent: (variant: 'large' | 'small') => React.ReactNode;
}

const DraggableItem: React.FC<DraggableItemProps> = ({ id, index, order, setOrder, renderContent }) => {
  const { impact } = useHaptics();
  const panX = useSharedValue(0);
  const panY = useSharedValue(0);
  const isDragging = useSharedValue(false);

  // We find which slot we currently belong to
  const slot = SLOTS[index];

  const pan = Gesture.Pan()
    .activateAfterLongPress(500)
    .onStart(() => {
      isDragging.value = true;
      runOnJS(impact)('heavy');
    })
    .onUpdate((e) => {
      panX.value = e.translationX;
      panY.value = e.translationY;
    })
    .onEnd((e) => {
      panX.value = withSpring(0, { damping: 20, stiffness: 200 });
      panY.value = withSpring(0, { damping: 20, stiffness: 200 });
      isDragging.value = false;

      // Find drop target
      const dropX = slot.left + (slot.width / 2) + e.translationX;
      const dropY = slot.top + (slot.height / 2) + e.translationY;

      let closestIdx = index;
      let minDistance = Infinity;
      SLOTS.forEach((s, idx) => {
        const sx = s.left + s.width / 2;
        const sy = s.top + s.height / 2;
        const dist = Math.sqrt(Math.pow(sx - dropX, 2) + Math.pow(sy - dropY, 2));
        if (dist < minDistance) {
          minDistance = dist;
          closestIdx = idx;
        }
      });

      if (closestIdx !== index) {
        runOnJS(impact)('light');
        const newOrder = [...order];
        // Swap
        const temp = newOrder[index];
        newOrder[index] = newOrder[closestIdx];
        newOrder[closestIdx] = temp;
        
        runOnJS(setOrder)(newOrder);
        runOnJS(saveGridOrder)(newOrder);
      }
    });

  const animatedStyle = useAnimatedStyle(() => {
    return {
      position: 'absolute',
      left: withSpring(slot.left, { damping: 20, stiffness: 150 }),
      top: withSpring(slot.top, { damping: 20, stiffness: 150 }),
      width: withSpring(slot.width, { damping: 20, stiffness: 150 }),
      height: withSpring(slot.height, { damping: 20, stiffness: 150 }),
      transform: [
        { translateX: panX.value },
        { translateY: panY.value },
        { scale: isDragging.value ? withSpring(1.05) : withSpring(1) }
      ],
      zIndex: isDragging.value ? 100 : 1,
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={animatedStyle}>
        {renderContent(slot.variant)}
      </Animated.View>
    </GestureDetector>
  );
};

export const DraggableDashboardGrid = ({ items, order, setOrder }: { items: Record<string, (variant: 'large' | 'small') => React.ReactNode>, order: string[], setOrder: (v: string[]) => void }) => {
  return (
    <View style={styles.gridContainer}>
      {order.map((id, index) => (
        <DraggableItem 
          key={id} 
          id={id} 
          index={index} 
          order={order} 
          setOrder={setOrder} 
          renderContent={items[id] || (() => <View />)} 
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  gridContainer: {
    height: GRID_HEIGHT,
    width: ROW_WIDTH,
    marginHorizontal: PADDING,
    marginBottom: Spacing.xl,
    position: 'relative',
  }
});
