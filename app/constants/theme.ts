import { Platform } from 'react-native';

import { legacyColors } from '@/constants/design-system';

/**
 * Dark-only palette. The app forces dark mode regardless of OS scheme.
 *
 * @deprecated Compatibility surface for the screens that have not been
 * migrated to the "Mesa de ronda" visual foundation yet. New code must use
 * the semantic roles in `@/constants/design-system`. The values below are
 * frozen so the unmigrated screens keep their current appearance; this export
 * is removed once the remaining screens are migrated.
 */
export const Colors = legacyColors;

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