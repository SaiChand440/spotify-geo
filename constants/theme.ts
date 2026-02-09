/**
 * Design system: colors, typography, spacing.
 * Light/dark aware; accent is Spotify-inspired with a refined teal.
 */

import { Platform } from 'react-native';

const accentLight = '#0D9488';
const accentDark = '#2DD4BF';

export const Colors = {
  light: {
    text: '#1A1A1E',
    textSecondary: '#6B7280',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    border: '#E2E8F0',
    borderSubtle: '#F1F5F9',
    tint: accentLight,
    icon: '#64748B',
    tabIconDefault: '#94A3B8',
    tabIconSelected: accentLight,
    success: '#059669',
    error: '#DC2626',
    inputBg: '#FFFFFF',
    cardBorder: '#E2E8F0',
  },
  dark: {
    text: '#F1F5F9',
    textSecondary: '#94A3B8',
    background: '#0F172A',
    surface: '#1E293B',
    surfaceElevated: '#334155',
    border: '#334155',
    borderSubtle: '#1E293B',
    tint: accentDark,
    icon: '#94A3B8',
    tabIconDefault: '#64748B',
    tabIconSelected: accentDark,
    success: '#34D399',
    error: '#F87171',
    inputBg: '#1E293B',
    cardBorder: '#334155',
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
