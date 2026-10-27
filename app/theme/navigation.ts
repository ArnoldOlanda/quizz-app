import { DarkTheme, type Theme } from '@react-navigation/native';

import { colors, fontFamilies, fontWeights } from '@/constants/design-system';

/**
 * Navigation theme for the "Mesa de ronda" direction.
 *
 * The navigator chrome reads from the same semantic roles as the rest of the
 * app: a true-black ground, near-black raised surfaces, hairline borders and
 * the single amber accent. Type uses the bundled Space Grotesk faces.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */
export const navigationTheme: Theme = {
  ...DarkTheme,
  dark: true,
  colors: {
    ...DarkTheme.colors,
    primary: colors.accent,
    background: colors.canvas,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    notification: colors.accent,
  },
  fonts: {
    regular: {
      fontFamily: fontFamilies.regular,
      fontWeight: fontWeights.regular,
    },
    medium: {
      fontFamily: fontFamilies.medium,
      fontWeight: fontWeights.medium,
    },
    bold: {
      fontFamily: fontFamilies.semibold,
      fontWeight: fontWeights.semibold,
    },
    heavy: {
      fontFamily: fontFamilies.semibold,
      fontWeight: fontWeights.semibold,
    },
  },
};
