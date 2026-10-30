import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';

/**
 * Visual and semantic state of an answer option.
 *
 * The state is explicit so a screen can render an option before, during and
 * after the outcome without the component guessing.
 */
export type AnswerOptionState =
  | 'idle'
  | 'selected'
  | 'correct'
  | 'incorrect'
  | 'disabled';

type OptionTone = {
  /** Surface of the option. */
  background: string;
  /** Border of the option. */
  border: string;
  /** Ink of the option text. */
  ink: string;
  /** Border of the letter marker. */
  markerBorder: string;
  /** Ink of the letter marker. */
  markerInk: string;
  /**
   * Written outcome sign. Meaning never depends on color alone, so a
   * correct or incorrect option also says so.
   */
  outcome?: string;
};

/**
 * Idle options are neutral and consistent with each other. Green and red
 * only appear once there is an outcome to report. The selected pick uses the
 * amber accent, which the direction reserves for live-round state.
 */
const TONES: Record<AnswerOptionState, OptionTone> = {
  idle: {
    background: colors.surface,
    border: colors.border,
    ink: colors.text,
    markerBorder: colors.border,
    markerInk: colors.textMuted,
  },
  selected: {
    background: colors.surfaceRaised,
    border: colors.accent,
    ink: colors.text,
    markerBorder: colors.accent,
    markerInk: colors.accent,
  },
  correct: {
    background: colors.successSurface,
    border: colors.success,
    ink: colors.text,
    markerBorder: colors.success,
    markerInk: colors.success,
    outcome: 'Correcta',
  },
  incorrect: {
    background: colors.dangerSurface,
    border: colors.danger,
    ink: colors.text,
    markerBorder: colors.danger,
    markerInk: colors.danger,
    outcome: 'Incorrecta',
  },
  disabled: {
    background: colors.surface,
    border: colors.border,
    ink: colors.textSubtle,
    markerBorder: colors.border,
    markerInk: colors.textSubtle,
  },
};

/** Spoken suffix that carries the state without relying on color. */
const STATE_SUFFIX: Partial<Record<AnswerOptionState, string>> = {
  selected: 'Seleccionada',
  correct: 'Correcta',
  incorrect: 'Incorrecta',
};

export interface AnswerOptionProps {
  /** Option marker, usually one of the `AnswerOption` letters (A, B, C, D). */
  letter: string;
  /** Text of the option. */
  text: string;
  /** Called when the option is pressed. Ignored while disabled. */
  onPress?: () => void;
  /** Visual and semantic state of the option. Defaults to `idle`. */
  state?: AnswerOptionState;
  /**
   * Renders the option as static content instead of a button.
   *
   * A read-only screen, such as the quiz detail, reuses the option language
   * without advertising an action the player cannot take.
   */
  readOnly?: boolean;
}

/**
 * One answer option of a live round or a practice question.
 *
 * The letter marker is a geometric square outline, not a colored icon
 * bubble. The option keeps a 44 point touch target, exposes a button role
 * with a spoken name, and answers presses with restrained feedback.
 */
export function AnswerOption({
  letter,
  text,
  onPress,
  state = 'idle',
  readOnly = false,
}: AnswerOptionProps) {
  const [pressed, setPressed] = useState(false);
  const tone = TONES[state];
  const isDisabled = state === 'disabled';

  const suffix = STATE_SUFFIX[state];
  const accessibleName = suffix
    ? `Opción ${letter}: ${text}. ${suffix}`
    : `Opción ${letter}: ${text}`;

  if (readOnly) {
    return (
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={accessibleName}
        style={[
          styles.option,
          { backgroundColor: tone.background, borderColor: tone.border },
        ]}
      >
        <View style={[styles.marker, { borderColor: tone.markerBorder }]}>
          <Text style={[styles.markerText, { color: tone.markerInk }]}>
            {letter}
          </Text>
        </View>

        <Text style={[styles.text, { color: tone.ink }]}>{text}</Text>

        {tone.outcome ? (
          <Text style={[styles.outcome, { color: tone.markerInk }]}>
            {tone.outcome}
          </Text>
        ) : null}
      </View>
    );
  }

  const handlePress = () => {
    if (isDisabled) {
      return;
    }

    onPress?.();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibleName}
      accessibilityState={{
        disabled: isDisabled,
        selected: state === 'selected',
      }}
      disabled={isDisabled}
      onPress={handlePress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.option,
        { backgroundColor: tone.background, borderColor: tone.border },
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.marker, { borderColor: tone.markerBorder }]}>
        <Text style={[styles.markerText, { color: tone.markerInk }]}>
          {letter}
        </Text>
      </View>

      <Text style={[styles.text, { color: tone.ink }]}>{text}</Text>

      {tone.outcome ? (
        <Text style={[styles.outcome, { color: tone.markerInk }]}>
          {tone.outcome}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  marker: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  markerText: {
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.label,
  },
  text: {
    flexShrink: 1,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
  },
  outcome: {
    marginLeft: 'auto',
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.caption,
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
});
