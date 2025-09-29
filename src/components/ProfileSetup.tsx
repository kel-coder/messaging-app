'use client';

import { useState } from 'react';
import { UserProfile, AVATAR_OPTIONS, THEMES, ThemeName } from '@/types';
import { useTheme } from '@/contexts/ThemeContext';

interface ProfileSetupProps {
  onComplete: (profile: UserProfile) => void;
  existingProfile?: UserProfile | null;
}

export default function ProfileSetup({ onComplete, existingProfile }: ProfileSetupProps) {
  const { currentTheme, changeTheme } = useTheme();
  const [formData, setFormData] = useState({
    username: existingProfile?.username || '',
    displayName: existingProfile?.displayName || '',
    bio: existingProfile?.bio || '',
    avatar: existingProfile?.avatar || '👤',
    theme: existingProfile?.theme || 'light' as ThemeName,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 2) {
      newErrors.username = 'Username must be at least 2 characters';
    } else if (formData.username.length > 20) {
      newErrors.username = 'Username must be less than 20 characters';
    }
    
    if (!formData.displayName.trim()) {
      newErrors.displayName = 'Display name is required';
    } else if (formData.displayName.length > 30) {
      newErrors.displayName = 'Display name must be less than 30 characters';
    }
    
    if (formData.bio.length > 150) {
      newErrors.bio = 'Bio must be less than 150 characters';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const profile: UserProfile = {
      id: existingProfile?.id || Date.now().toString(),
      username: formData.username.trim(),
      displayName: formData.displayName.trim(),
      bio: formData.bio.trim(),
      avatar: formData.avatar,
      theme: formData.theme,
      joinDate: existingProfile?.joinDate || Date.now(),
    };

    changeTheme(formData.theme);
    onComplete(profile);
  };

  const handleThemeChange = (theme: ThemeName) => {
    setFormData(prev => ({ ...prev, theme }));
    changeTheme(theme);
  };

  const themeStyles = {
    backgroundColor: currentTheme.colors.primary,
    color: currentTheme.colors.textPrimary,
    minHeight: '100vh',
  };

  const cardStyles = {
    backgroundColor: currentTheme.colors.secondary,
    borderColor: currentTheme.colors.border,
  };

  const inputStyles = {
    backgroundColor: currentTheme.colors.primary,
    borderColor: currentTheme.colors.border,
    color: currentTheme.colors.textPrimary,
  };

  const buttonStyles = {
    backgroundColor: currentTheme.colors.accent,
    color: currentTheme.colors.textAccent,
  };

  return (
    <div style={themeStyles} className="flex items-center justify-center p-4">
      <div 
        style={cardStyles} 
        className="w-full max-w-2xl p-8 rounded-xl border shadow-lg"
      >
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">
            {existingProfile ? '✏️ Edit Profile' : '👋 Welcome! Set Up Your Profile'}
          </h1>
          <p style={{ color: currentTheme.colors.textSecondary }} className="text-lg">
            {existingProfile 
              ? 'Update your profile and customize your chat experience'
              : 'Create your profile to start chatting'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Avatar Selection */}
          <div>
            <label className="block text-sm font-semibold mb-3">Choose Your Avatar</label>
            <div className="grid grid-cols-8 gap-3">
              {AVATAR_OPTIONS.map((avatar) => (
                <button
                  key={avatar}
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, avatar }))}
                  className={`text-2xl p-3 rounded-lg border-2 transition-all hover:scale-110 ${
                    formData.avatar === avatar 
                      ? 'border-current shadow-lg transform scale-105' 
                      : 'border-transparent hover:border-current'
                  }`}
                  style={{
                    backgroundColor: formData.avatar === avatar ? currentTheme.colors.accent : 'transparent',
                    borderColor: formData.avatar === avatar ? currentTheme.colors.accent : currentTheme.colors.border,
                  }}
                >
                  {avatar}
                </button>
              ))}
            </div>
          </div>

          {/* Username */}
          <div>
            <label className="block text-sm font-semibold mb-2">Username *</label>
            <input
              type="text"
              value={formData.username}
              onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
              style={inputStyles}
              className="w-full p-3 rounded-lg border focus:outline-none focus:ring-2"
              placeholder="Enter your username"
              maxLength={20}
            />
            {errors.username && (
              <p style={{ color: currentTheme.colors.error }} className="text-sm mt-1">
                {errors.username}
              </p>
            )}
          </div>

          {/* Display Name */}
          <div>
            <label className="block text-sm font-semibold mb-2">Display Name *</label>
            <input
              type="text"
              value={formData.displayName}
              onChange={(e) => setFormData(prev => ({ ...prev, displayName: e.target.value }))}
              style={inputStyles}
              className="w-full p-3 rounded-lg border focus:outline-none focus:ring-2"
              placeholder="How should others see your name?"
              maxLength={30}
            />
            {errors.displayName && (
              <p style={{ color: currentTheme.colors.error }} className="text-sm mt-1">
                {errors.displayName}
              </p>
            )}
          </div>

          {/* Bio */}
          <div>
            <label className="block text-sm font-semibold mb-2">Bio</label>
            <textarea
              value={formData.bio}
              onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
              style={inputStyles}
              className="w-full p-3 rounded-lg border focus:outline-none focus:ring-2 resize-none"
              placeholder="Tell others about yourself... (optional)"
              rows={3}
              maxLength={150}
            />
            <div className="flex justify-between mt-1">
              {errors.bio && (
                <p style={{ color: currentTheme.colors.error }} className="text-sm">
                  {errors.bio}
                </p>
              )}
              <p style={{ color: currentTheme.colors.textSecondary }} className="text-sm ml-auto">
                {formData.bio.length}/150
              </p>
            </div>
          </div>

          {/* Theme Selection */}
          <div>
            <label className="block text-sm font-semibold mb-3">Choose Your Theme</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Object.entries(THEMES).map(([key, theme]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleThemeChange(key as ThemeName)}
                  className={`p-4 rounded-lg border-2 text-center transition-all hover:scale-105 ${
                    formData.theme === key 
                      ? 'border-current shadow-lg transform scale-105' 
                      : 'border-transparent hover:border-current'
                  }`}
                  style={{
                    backgroundColor: theme.colors.primary,
                    color: theme.colors.textPrimary,
                    borderColor: formData.theme === key ? currentTheme.colors.accent : theme.colors.border,
                  }}
                >
                  <div className="font-semibold text-sm">{theme.displayName}</div>
                  <div 
                    className="w-full h-2 rounded mt-2"
                    style={{ backgroundColor: theme.colors.accent }}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            style={buttonStyles}
            className="w-full py-4 px-6 rounded-lg font-semibold text-lg transition-all hover:scale-105 hover:shadow-lg"
          >
            {existingProfile ? '💾 Save Changes' : '🚀 Start Chatting!'}
          </button>
        </form>
      </div>
    </div>
  );
}
