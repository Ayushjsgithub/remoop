import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, StyleSheet, Animated, Text, TouchableOpacity, Keyboard } from 'react-native';
import { QuickTodoItem } from './QuickTodoItem';
import { loadTodos, toggleTodo, deleteTodo, addTodo } from '@/utils/storage';
import { QuickTodo } from '@/utils/types';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import { useAccentColor } from '@/context/ThemeColorContext';
import { SectionHeader } from './SectionHeader';
import { Input } from './Input';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useHaptics } from '@/hooks/useHaptics';

interface QuickTodoListProps {
  onAllCompleted?: (x: number, y: number) => void;
}

export const QuickTodoList: React.FC<QuickTodoListProps> = ({ onAllCompleted }) => {
  const [todos, setTodos] = useState<QuickTodo[]>([]);
  const [inputText, setInputText] = useState('');
  const [isDaily, setIsDaily] = useState(false);
  const { accentColor } = useAccentColor();
  const { impact, notification } = useHaptics();
  const fadeAnim = useState(new Animated.Value(1))[0];
  const lastAllCompleted = useRef(false);

  const fetchTodos = async () => {
    const data = await loadTodos();
    setTodos(data);
  };

  useFocusEffect(
    useCallback(() => {
      fetchTodos();
    }, [])
  );

  const handleAdd = async () => {
    if (!inputText.trim()) return;
    
    impact('medium');
    await addTodo(inputText.trim(), isDaily);
    setInputText('');
    Keyboard.dismiss();
    await fetchTodos();
  };

  const handleToggle = async (id: string) => {
    await toggleTodo(id);
    await fetchTodos();
  };

  const handleDelete = async (id: string) => {
    await deleteTodo(id);
    await fetchTodos();
  };

  const allCompleted = todos.length > 0 && todos.every(t => t.completed);

  useEffect(() => {
    if (allCompleted) {
      if (!lastAllCompleted.current) {
        notification('success');
        onAllCompleted?.(200, 300);
        lastAllCompleted.current = true;
      }
      Animated.timing(fadeAnim, {
        toValue: 0.6,
        duration: 500,
        useNativeDriver: true,
      }).start();
    } else {
      lastAllCompleted.current = false;
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [allCompleted]);

  return (
    <View style={styles.container}>
      <SectionHeader title="Quick Tasks" onAction={() => {}} actionLabel="" />
      
      <View style={styles.inputRow}>
        <View style={styles.inputContainer}>
          <Input
            placeholder="Add a quick task..."
            value={inputText}
            onChangeText={setInputText}
            containerStyle={styles.input}
            onSubmitEditing={handleAdd}
            returnKeyType="done"
          />
        </View>
        
        <TouchableOpacity 
          style={[styles.dailyToggle, isDaily && { backgroundColor: accentColor + '20', borderColor: accentColor }]} 
          onPress={() => {
            impact('light');
            setIsDaily(!isDaily);
          }}
        >
          <Ionicons name="repeat" size={20} color={isDaily ? accentColor : Colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.addButton, { backgroundColor: accentColor }]} 
          onPress={handleAdd}
        >
          <Ionicons name="add" size={28} color="#000" />
        </TouchableOpacity>
      </View>

      <Animated.View style={{ opacity: fadeAnim }}>
        {allCompleted && todos.length > 0 ? (
          <TouchableOpacity 
            style={styles.clearedContainer}
            onPress={() => {
              impact('light');
            }}
          >
            <Text style={[styles.clearedText, { color: accentColor }]}>All cleared! Great job.</Text>
          </TouchableOpacity>
        ) : null}

        <View style={styles.list}>
          {todos.map(todo => (
            <QuickTodoItem 
              key={todo.id} 
              todo={todo} 
              onToggle={handleToggle} 
              onDelete={handleDelete} 
            />
          ))}
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.huge,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  inputContainer: {
    flex: 1,
  },
  input: {
    marginBottom: 0,
  },
  dailyToggle: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceRaised,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    gap: 2,
  },
  clearedContainer: {
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: Radius.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed',
  },
  clearedText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
  },
});
