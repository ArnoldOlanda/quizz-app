import { Platform } from 'react-native';

/**
 * Dark-only palette. The app forces dark mode regardless of OS scheme.
 * Tokens are semantic — use them instead of hardcoded hex colors.
 *
 * Hierarchy (top → bottom in lightness):
 *   background      #444  → base
 *   border          #555  → edges, slightly lighter than bg to be visible
 *   surfaceMuted    #3A3A → subtle contrast zones
 *   surface         #3A3A → cards / inputs / elevated blocks
 *   primary         #4DA3D9 → accent (calibrated for WCAG AA on #444)
 */
export const Colors = {
  background: '#444444',
  surface: '#3A3A3A',
  surfaceMuted: '#2F2F2F',
  border: '#555555',
  borderStrong: '#666666',

  text: '#EDEDED',
  textMuted: '#A0A0A0',
  textInverse: '#1A1A1A',

  icon: '#A0A0A0',
  iconActive: '#EDEDED',

  primary: '#4DA3D9',
  primaryPressed: '#3A8FBE',
  onPrimary: '#FFFFFF',

  accent: '#8B5CF6',
  accentPressed: '#7C4DEF',
  onAccent: '#FFFFFF',

  tabActive: '#4DA3D9',
  tabInactive: '#888888',
  tabBarBorder: '#555555',

  danger: '#F87171',
  dangerBackground: '#3A2A2A',

  success: '#34D399',
  successBackground: '#1F3A2E',

  warning: '#FBBF24',
  warningBackground: '#3A3320',

  info: '#4DA3D9',
  infoBackground: '#1F2E3A',

  overlay: 'rgba(0,0,0,0.6)',
};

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
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});