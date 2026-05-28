import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile } from './types';

export const PROFILE_KEY = 'REMOOP_PROFILE';

export const loadProfile = async (): Promise<UserProfile | null> => {
  try {
    const data = await AsyncStorage.getItem(PROFILE_KEY);
    return data ? JSON.parse(data) : null;
  } catch (e) {
    console.error('Failed to load profile:', e);
    return null;
  }
};

export const saveProfile = async (profile: UserProfile): Promise<void> => {
  try {
    await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch (e) {
    console.error('Failed to save profile:', e);
  }
};

export const isProfileSetup = async (): Promise<boolean> => {
  const profile = await loadProfile();
  return !!profile?.setupComplete;
};
