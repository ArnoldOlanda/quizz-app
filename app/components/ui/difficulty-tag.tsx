import { StyleSheet, Text, View } from 'react-native';

import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';
import { Difficulty } from '@/types';

/**
 * Sentence-case labels for every difficulty level.
 *
 * The vocabulary follows the product voice (informal Argentine Spanish) that
 * the existing quiz screens already use.
 */
export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  [Difficulty.EASY]: 'Fácil',
  [Difficulty.MEDIUM]: 'Media',
  [Difficulty.HARD]: 'Difícil',
};

type DifficultyTone = {
  /** Quiet tinted surface that carries the status without shouting. */
  surface: string;
  /** Status ink, readable on that surface. */
  ink: string;
};

/**
 * Difficulty reads as a status, never as decoration: each level owns a pale
 * surface and the matching status ink. The accent stays reserved for the
 * live round.
 */
const DIFFICULTY_TONES: Record<Difficulty, DifficultyTone> = {
  [Difficulty.EASY]: { surface: colors.successSurface, ink: colors.success },
  [Difficulty.MEDIUM]: { surface: colors.warningSurface, ink: colors.warning },
  [Difficulty.HARD]: { surface: colors.dangerSurface, ink: colors.danger },
};

export interface DifficultyTagProps {
  /** Difficulty level to describe. */
  difficulty: Difficulty;
  /** Overrides the spoken label, for example "Nivel de dificultad fácil". */
  accessibilityLabel?: string;
}

/**
 * Compact difficulty label.
 *
 * The tag is a small square-cornered tile on a pale status surface, never a
 * pill: no uppercase transform, no extra tracking, and no shadow. The
 * semantic roles come from the design tokens.
 */
export function DifficultyTag({
  difficulty,
  accessibilityLabel,
}: DifficultyTagProps) {
  const label = DIFFICULTY_LABELS[difficulty];
  const tone = DIFFICULTY_TONES[difficulty];

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? `Dificultad ${label.toLowerCase()}`}
      style={[styles.tag, { backgroundColor: tone.surface }]}
    >
      <Text style={[styles.label, { color: tone.ink }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  label: {
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.caption,
  },
});
