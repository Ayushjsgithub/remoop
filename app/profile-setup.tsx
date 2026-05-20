import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import { Input } from '@/components/remoop/Input';
import { Button } from '@/components/remoop/Button';
import { UserProfile } from '@/utils/types';
import { useAccentColor } from '@/context/ThemeColorContext';
import { useProfile } from '@/context/ProfileContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConfirmDialog } from '@/components/remoop/ConfirmDialog';

const COLOR_OPTIONS = [
  { name: 'Mint', value: Colors.palette.green },
  { name: 'Peach', value: Colors.palette.orange },
  { name: 'Sky', value: Colors.palette.blue },
  { name: 'Pink', value: Colors.palette.pink },
  { name: 'Lavender', value: Colors.palette.purple },
  { name: 'Cream', value: Colors.palette.yellow },
  { name: 'Cyan', value: Colors.palette.cyan },
  { name: 'Red', value: Colors.palette.red },
];

export default function ProfileSetupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setAccentColor } = useAccentColor();
  const { updateProfile } = useProfile();
  
  const [name, setName] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [fabColor, setFabColor] = useState(Colors.palette.purple);
  const [loading, setLoading] = useState(false);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [errorConfig, setErrorConfig] = useState({ title: '', message: '' });

  const showError = (title: string, message: string) => {
    setErrorConfig({ title, message });
    setErrorModalVisible(true);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleComplete = async () => {
    if (!name.trim()) {
      showError('Required', 'Please enter your name');
      return;
    }

    setLoading(true);
    const profile: UserProfile = {
      name: name.trim(),
      avatarUri,
      fabColor,
      setupComplete: true,
      hapticsEnabled: true,
    };

    try {
      await updateProfile(profile);
      setAccentColor(fabColor);
      router.replace('/(tabs)');
    } catch (e) {
      showError('Error', 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={styles.container}
    >
      <ScrollView 
        contentContainerStyle={[styles.scrollContent, { paddingTop: Math.max(insets.top, Spacing.xl) }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.emoji}>✌️</Text>
          <Text style={styles.title}>Welcome to Remoop</Text>
          <Text style={styles.subtitle}>{"Let's"} set up your profile to get started.</Text>
        </View>

        <TouchableOpacity onPress={pickImage} style={[styles.avatarContainer, { borderColor: fabColor }]}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarPlaceholderText}>Add Photo</Text>
            </View>
          )}
          <View style={[styles.editBadge, { backgroundColor: fabColor }]}>
            <Text style={styles.editBadgeText}>+</Text>
          </View>
        </TouchableOpacity>

        <Input
          label="What's your name?"
          placeholder="e.g. Ayush"
          value={name}
          onChangeText={setName}
          containerStyle={styles.input}
        />

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Pick your theme color</Text>
          <View style={styles.colorGrid}>
            {COLOR_OPTIONS.map((option) => {
              const isActive = fabColor === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  onPress={() => setFabColor(option.value)}
                  style={[
                    styles.colorChip,
                    isActive ? { borderColor: option.value, backgroundColor: 'rgba(255,255,255,0.05)' } : null
                  ]}
                >
                  <View style={[styles.colorDot, { backgroundColor: option.value }]} />
                  <Text style={[
                    styles.colorName,
                    isActive ? { color: Colors.textPrimary } : null
                  ]}>
                    {option.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <Button 
          title="Get Started" 
          onPress={handleComplete} 
          loading={loading}
          style={[styles.button, { backgroundColor: fabColor }]}
          textStyle={{ color: '#000000' }}
        />
      </ScrollView>

      <ConfirmDialog
        visible={errorModalVisible}
        title={errorConfig.title}
        message={errorConfig.message}
        onConfirm={() => setErrorModalVisible(false)}
        onCancel={() => setErrorModalVisible(false)}
        showCancel={false}
        confirmText="Got it"
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: Spacing.xl,
    paddingTop: 80,
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.huge,
  },
  emoji: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 32,
    fontFamily: Fonts.extraBold,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    fontFamily: Fonts.regular,
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  avatarContainer: {
    marginBottom: Spacing.huge,
    position: 'relative',
    borderWidth: 2,
    borderRadius: 64,
    padding: 4,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  avatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.surfaceRaised,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: 'dashed',
  },
  avatarPlaceholderText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontFamily: Fonts.medium,
  },
  editBadge: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editBadgeText: {
    color: '#000',
    fontSize: 18,
    fontFamily: Fonts.bold,
  },
  input: {
    width: '100%',
  },
  section: {
    width: '100%',
    marginBottom: Spacing.huge,
  },
  sectionLabel: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontFamily: Fonts.medium,
    marginBottom: Spacing.md,
    marginLeft: Spacing.xs,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  colorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceRaised,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: Spacing.sm,
  },
  colorName: {
    fontSize: 14,
    fontFamily: Fonts.bold,
    color: Colors.textSecondary,
  },
  button: {
    width: '100%',
    marginTop: Spacing.md,
  },
});
