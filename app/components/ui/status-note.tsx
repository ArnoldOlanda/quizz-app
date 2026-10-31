import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';

/**
 * Written status note for the "Mesa de ronda" direction.
 *
 * A failure and a success are both a sentence on a status surface. The
 * reader learns what happened from the words, never from a color block and
 * never from a glyph, and the note carries no icon.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export type StatusNoteTone = 'danger' | 'success';

export interface StatusNoteProps {
  /** The written outcome. */
  message: string;
  /** The outcome the note reports. Defaults to `danger`. */
  tone?: StatusNoteTone;
  testID?: string;
}

const TONE_TOKENS: Record<StatusNoteTone, { surface: string; text: string }> = {
  danger: { surface: colors.dangerSurface, text: colors.danger },
  success: { surface: colors.successSurface, text: colors.success },
};

export function StatusNote({
  message,
  tone = 'danger',
  testID,
}: StatusNoteProps): ReactNode {
  const tokens = TONE_TOKENS[tone];

  return (
    <View
      testID={testID}
      accessibilityLiveRegion={tone === 'success' ? 'polite' : 'none'}
      style={[styles.container, { backgroundColor: tokens.surface }]}
    >
      <Text
        accessibilityRole={tone === 'danger' ? 'alert' : undefined}
        style={[styles.message, { color: tokens.text }]}
      >
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  message: {
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.label,
    textAlign: 'center',
  },
});
