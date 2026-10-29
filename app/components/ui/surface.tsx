import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii, spacing } from '@/constants/design-system';

/**
 * Elevation primitive for the "Mesa de ronda" direction.
 *
 * A surface is a lightness step on the black ground — never a resting shadow
 * and never a border. The accent tone is the quiet amber-tinted zone, not the
 * amber itself, so it never competes with the live round.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export type SurfaceTone = 'default' | 'raised' | 'accent';

export interface SurfaceProps {
  /** Lightness step of the surface. Defaults to `default`. */
  tone?: SurfaceTone;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  testID?: string;
}

const TONE_BACKGROUNDS: Record<SurfaceTone, string> = {
  default: colors.surface,
  raised: colors.surfaceRaised,
  accent: colors.accentSurface,
};

export function Surface({
  tone = 'default',
  style,
  children,
  testID,
}: SurfaceProps): ReactNode {
  return (
    <View
      testID={testID}
      style={[styles.base, { backgroundColor: TONE_BACKGROUNDS[tone] }, style]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.md,
    padding: spacing.lg,
  },
});
