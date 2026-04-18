import React, { createContext, useContext, useState, useEffect } from 'react';
import { loadProfile, saveProfile as saveProfileToStorage } from '@/utils/profileStorage';
import { UserProfile } from '@/utils/types';

interface ProfileContextType {
  profile: UserProfile | null;
  refreshProfile: () => Promise<void>;
  updateProfile: (newProfile: UserProfile) => Promise<void>;
}

const ProfileContext = createContext<ProfileContextType>({
  profile: null,
  refreshProfile: async () => {},
  updateProfile: async () => {},
});

export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const refreshProfile = async () => {
    const data = await loadProfile();
    if (data) {
      if (data.hapticsEnabled === undefined) {
        data.hapticsEnabled = true;
      }
      if (data.strongRingsEnabled === undefined) {
        data.strongRingsEnabled = false;
      }
    }
    setProfile(data);
  };

  const updateProfile = async (newProfile: UserProfile) => {
    await saveProfileToStorage(newProfile);
    setProfile(newProfile);
  };

  useEffect(() => {
    refreshProfile();
  }, []);

  return (
    <ProfileContext.Provider value={{ profile, refreshProfile, updateProfile }}>
      {children}
    </ProfileContext.Provider>
  );
};

export const useProfile = () => useContext(ProfileContext);
