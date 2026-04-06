export interface Message {
  id: string;
  text: string;
  username: string;
  timestamp: number;
  avatar?: string;
  clientMsgId?: string;
  status?: 'sending' | 'delivered' | 'read';
}

export interface OnlineUser {
  username: string;
  displayName: string;
  avatar: string;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  avatar: string;
  joinDate: number;
  theme: ThemeName;
}

export type ThemeName = 'light' | 'dark' | 'ocean' | 'forest' | 'sunset' | 'lavender' | 'cyberpunk';

export interface Theme {
  name: ThemeName;
  displayName: string;
  colors: {
    // Background colors
    primary: string;
    secondary: string;
    accent: string;
    
    // Text colors
    textPrimary: string;
    textSecondary: string;
    textAccent: string;
    
    // Message colors
    messageSent: string;
    messageReceived: string;
    messageSentText: string;
    messageReceivedText: string;
    
    // UI elements
    border: string;
    hover: string;
    focus: string;
    
    // Status colors
    success: string;
    error: string;
    warning: string;
    info: string;
  };
}

export const AVATAR_OPTIONS = [
  '👤', '👨', '👩', '🧑', '👨‍💻', '👩‍💻', '🧑‍💻',
  '👨‍🎨', '👩‍🎨', '🧑‍🎨', '👨‍🚀', '👩‍🚀', '🧑‍🚀',
  '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼',
  '🦁', '🐯', '🐨', '🐙', '🦄', '🐲', '🤖', '👽',
  '🌟', '⭐', '💫', '✨', '🔥', '⚡', '💎', '🎯'
];

export const THEMES: Record<ThemeName, Theme> = {
  light: {
    name: 'light',
    displayName: '☀️ Light',
    colors: {
      primary: '#ffffff',
      secondary: '#f8fafc',
      accent: '#3b82f6',
      textPrimary: '#1f2937',
      textSecondary: '#6b7280',
      textAccent: '#ffffff',
      messageSent: '#3b82f6',
      messageReceived: '#ffffff',
      messageSentText: '#ffffff',
      messageReceivedText: '#1f2937',
      border: '#e5e7eb',
      hover: '#f3f4f6',
      focus: '#3b82f6',
      success: '#10b981',
      error: '#ef4444',
      warning: '#f59e0b',
      info: '#3b82f6',
    },
  },
  dark: {
    name: 'dark',
    displayName: '🌙 Dark',
    colors: {
      primary: '#1f2937',
      secondary: '#111827',
      accent: '#6366f1',
      textPrimary: '#f9fafb',
      textSecondary: '#d1d5db',
      textAccent: '#ffffff',
      messageSent: '#6366f1',
      messageReceived: '#374151',
      messageSentText: '#ffffff',
      messageReceivedText: '#f9fafb',
      border: '#374151',
      hover: '#4b5563',
      focus: '#6366f1',
      success: '#10b981',
      error: '#ef4444',
      warning: '#f59e0b',
      info: '#6366f1',
    },
  },
  ocean: {
    name: 'ocean',
    displayName: '🌊 Ocean',
    colors: {
      primary: '#0f172a',
      secondary: '#1e293b',
      accent: '#0ea5e9',
      textPrimary: '#f1f5f9',
      textSecondary: '#cbd5e1',
      textAccent: '#ffffff',
      messageSent: '#0ea5e9',
      messageReceived: '#334155',
      messageSentText: '#ffffff',
      messageReceivedText: '#f1f5f9',
      border: '#475569',
      hover: '#64748b',
      focus: '#0ea5e9',
      success: '#06b6d4',
      error: '#e11d48',
      warning: '#eab308',
      info: '#0ea5e9',
    },
  },
  forest: {
    name: 'forest',
    displayName: '🌲 Forest',
    colors: {
      primary: '#14532d',
      secondary: '#15803d',
      accent: '#22c55e',
      textPrimary: '#f0fdf4',
      textSecondary: '#bbf7d0',
      textAccent: '#ffffff',
      messageSent: '#22c55e',
      messageReceived: '#166534',
      messageSentText: '#ffffff',
      messageReceivedText: '#f0fdf4',
      border: '#16a34a',
      hover: '#15803d',
      focus: '#22c55e',
      success: '#22c55e',
      error: '#dc2626',
      warning: '#eab308',
      info: '#06b6d4',
    },
  },
  sunset: {
    name: 'sunset',
    displayName: '🌅 Sunset',
    colors: {
      primary: '#431407',
      secondary: '#9a3412',
      accent: '#f97316',
      textPrimary: '#fff7ed',
      textSecondary: '#fed7aa',
      textAccent: '#ffffff',
      messageSent: '#f97316',
      messageReceived: '#7c2d12',
      messageSentText: '#ffffff',
      messageReceivedText: '#fff7ed',
      border: '#ea580c',
      hover: '#c2410c',
      focus: '#f97316',
      success: '#22c55e',
      error: '#dc2626',
      warning: '#eab308',
      info: '#06b6d4',
    },
  },
  lavender: {
    name: 'lavender',
    displayName: '💜 Lavender',
    colors: {
      primary: '#4c1d95',
      secondary: '#5b21b6',
      accent: '#a855f7',
      textPrimary: '#faf5ff',
      textSecondary: '#e9d5ff',
      textAccent: '#ffffff',
      messageSent: '#a855f7',
      messageReceived: '#6d28d9',
      messageSentText: '#ffffff',
      messageReceivedText: '#faf5ff',
      border: '#8b5cf6',
      hover: '#7c3aed',
      focus: '#a855f7',
      success: '#22c55e',
      error: '#dc2626',
      warning: '#eab308',
      info: '#06b6d4',
    },
  },
  cyberpunk: {
    name: 'cyberpunk',
    displayName: '🤖 Cyberpunk',
    colors: {
      primary: '#0c0a09',
      secondary: '#1c1917',
      accent: '#22d3ee',
      textPrimary: '#00ff88',
      textSecondary: '#84cc16',
      textAccent: '#000000',
      messageSent: '#22d3ee',
      messageReceived: '#292524',
      messageSentText: '#000000',
      messageReceivedText: '#00ff88',
      border: '#44cc11',
      hover: '#365314',
      focus: '#22d3ee',
      success: '#00ff88',
      error: '#ff0080',
      warning: '#ffff00',
      info: '#22d3ee',
    },
  },
};