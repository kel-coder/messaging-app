'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Theme, ThemeName, THEMES, UserProfile } from '@/types';

interface ThemeContextType {
  currentTheme: Theme;
  themeName: ThemeName;
  changeTheme: (theme: ThemeName) => void;
  userProfile: UserProfile | null;
  updateUserProfile: (profile: Partial<UserProfile>) => void;
  setUserProfile: (profile: UserProfile) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEYS = {
  USER_PROFILE: 'messaging-app-user-profile',
  THEME: 'messaging-app-theme'
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeName, setThemeName] = useState<ThemeName>('light');
  const [userProfile, setUserProfileState] = useState<UserProfile | null>(null);

  // Load saved preferences on mount
  useEffect(() => {
    // Load theme preference
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) as ThemeName;
    if (savedTheme && THEMES[savedTheme]) {
      setThemeName(savedTheme);
    }

    // Load user profile
    const savedProfile = localStorage.getItem(STORAGE_KEYS.USER_PROFILE);
    if (savedProfile) {
      try {
        const profile = JSON.parse(savedProfile) as UserProfile;
        setUserProfileState(profile);
        // Use theme from profile if available
        if (profile.theme && THEMES[profile.theme]) {
          setThemeName(profile.theme);
        }
      } catch (error) {
        console.error('Error loading user profile:', error);
      }
    }
  }, []);

  // Save theme when it changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.THEME, themeName);
    // Update CSS custom properties for dynamic theming
    const theme = THEMES[themeName];
    const root = document.documentElement;
    
    Object.entries(theme.colors).forEach(([key, value]) => {
      root.style.setProperty(`--color-${key}`, value);
    });
  }, [themeName]);

  // Save user profile when it changes
  useEffect(() => {
    if (userProfile) {
      localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(userProfile));
    }
  }, [userProfile]);

  const changeTheme = (newTheme: ThemeName) => {
    setThemeName(newTheme);
    // Update user profile if exists
    if (userProfile) {
      const updatedProfile = { ...userProfile, theme: newTheme };
      setUserProfileState(updatedProfile);
    }
  };

  const updateUserProfile = (updates: Partial<UserProfile>) => {
    if (userProfile) {
      const updatedProfile = { ...userProfile, ...updates };
      setUserProfileState(updatedProfile);
      
      // Update theme if theme was changed
      if (updates.theme && updates.theme !== themeName) {
        setThemeName(updates.theme);
      }
    }
  };

  const setUserProfile = (profile: UserProfile) => {
    setUserProfileState(profile);
    setThemeName(profile.theme);
  };

  return (
    <ThemeContext.Provider
      value={{
        currentTheme: THEMES[themeName],
        themeName,
        changeTheme,
        userProfile,
        updateUserProfile,
        setUserProfile,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};