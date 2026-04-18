import React, { createContext, useContext, useState, useEffect } from 'react';
import { Colors } from '@/constants/theme';
import { loadProfile } from '@/utils/profileStorage';

interface ThemeColorContextType {
  accentColor: string;
  setAccentColor: (color: string) => void;
}

const ThemeColorContext = createContext<ThemeColorContextType>({
  accentColor: Colors.brand,
  setAccentColor: () => {},
});

export const ThemeColorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [accentColor, setAccentColor] = useState(Colors.brand);

  useEffect(() => {
    async function initColor() {
      const profile = await loadProfile();
      if (profile?.fabColor) {
        setAccentColor(profile.fabColor);
      }
    }
    initColor();
  }, []);

  return (
    <ThemeColorContext.Provider value={{ accentColor, setAccentColor }}>
      {children}
    </ThemeColorContext.Provider>
  );
};

export const useAccentColor = () => useContext(ThemeColorContext);
