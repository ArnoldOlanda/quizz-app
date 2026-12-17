import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Difficulty } from '@/types';
import { DIFFICULTY_LABELS } from './difficulty-tag';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';

/**
 * Quiet written difficulty control for the "Mesa de ronda" direction.
 *
 * Three options, one of them selected. The selection is announced with
 * `accessibilityState.selected` and marked by the focused edge and the text
 * tier, never by a saturated fill: difficulty is a status, and a status is
 * never decoration. The amber accent stays out of it.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

const DIFFICULTY_OPTIONS = [
  { value: Difficulty.EASY, label: DIFFICULTY_LABELS[Difficulty.EASY], emoji: '😌' },
  { value: Difficulty.MEDIUM, label: DIFFICULTY_LABELS[Difficulty.MEDIUM], emoji: '🤔' },
  { value: Difficulty.HARD, label: DIFFICULTY_LABELS[Difficulty.HARD], emoji: '🔥' },
];

export interface DifficultySelectorProps {
  /** The selected difficulty. */
  value: Difficulty;
  /** Called with the new difficulty when an option is pressed. */
  onChange: (value: Difficulty) => void;
  /** Writes the active option out under the control. */
  showReadout?: boolean;
  testID?: string;
}

export function DifficultySelector({
  value,
  onChange,
  showReadout = false,
  testID,
}: DifficultySelectorProps) {
  const selected = DIFFICULTY_OPTIONS.find((option) => option.value === value);

  return (
    <View style={styles.group} testID={testID}>
      <Text style={styles.label}>Dificultad</Text>

      <View style={styles.row}>
        {DIFFICULTY_OPTIONS.map((option) => {
          const isActive = value === option.value;

          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              accessibilityState={{ selected: isActive }}
              onPress={() => onChange(option.value)}
              style={[styles.option, isActive ? styles.optionActive : null]}
            >
              <View style={styles.optionContent}>
                <Text
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  style={styles.optionEmoji}
                >
                  {option.emoji}
                </Text>
                <Text style={[styles.optionText, isActive ? styles.optionTextActive : null]}>
                  {option.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {showReadout ? (
        <Text style={styles.readout}>Dificultad: {selected ? selected.label : ''}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  label: {
    color: colors.textMuted,
    fontFamily: fontFamilies.medium,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.medium,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  option: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.sm,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minHeight: spacing.xxxl,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.md,
  },
  optionContent: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
  },
  optionEmoji: {
    fontSize: fontSizes.label,
  },
  optionActive: {
    borderColor: colors.borderStrong,
  },
  optionText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.medium,
    fontSize: fontSizes.label,
    fontWeight: fontWeights.medium,
  },
  optionTextActive: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
  },
  readout: {
    color: colors.text,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
    fontWeight: fontWeights.regular,
  },
});
