import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { colors, radii } from '@/constants/design-system';

export interface BackArrowButtonProps {
  onPress: () => void;
}

/**
 * Icon-only way back: the arrow already says "go back", so it carries no
 * text. The accessible name stays "Volver" and the target is 48x48.
 */
export function BackArrowButton({ onPress }: BackArrowButtonProps): ReactNode {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Volver"
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Ionicons
        testID="back-arrow"
        name="arrow-back"
        size={22}
        color={colors.text}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  pressed: {
    opacity: 0.7,
  },
});
