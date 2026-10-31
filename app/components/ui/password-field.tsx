import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { TextField, type TextFieldProps } from './text-field';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
} from '@/constants/design-system';

/**
 * Password field for the "Mesa de ronda" direction.
 *
 * The field keeps the secure entry and adds a reveal control that names its
 * own action in writing — "Mostrar" / "Ocultar" — so the state never lives
 * in a glyph. The control sits inside the field and keeps a full touch
 * target.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export interface PasswordFieldProps
  extends Omit<TextFieldProps, 'label' | 'secureTextEntry'> {
  /** Visible label of the field. Defaults to `Contraseña`. */
  label?: string;
}

export function PasswordField({
  label = 'Contraseña',
  error,
  testID,
  ...inputProps
}: PasswordFieldProps): ReactNode {
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      {...inputProps}
      testID={testID}
      label={label}
      error={error}
      secureTextEntry={!visible}
      trailing={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            visible ? 'Ocultar contraseña' : 'Mostrar contraseña'
          }
          onPress={() => setVisible((value) => !value)}
          style={styles.toggle}
        >
          <Text style={styles.toggleLabel}>
            {visible ? 'Ocultar' : 'Mostrar'}
          </Text>
        </Pressable>
      }
    />
  );
}

const styles = StyleSheet.create({
  toggle: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  toggleLabel: {
    color: colors.text,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
  },
});
