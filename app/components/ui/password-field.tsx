import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { TextField, type TextFieldProps } from './text-field';
import { colors, spacing } from '@/constants/design-system';

/**
 * Password field for the "Mesa de ronda" direction.
 *
 * The field keeps the secure entry and adds an eye icon that reveals or hides
 * the password. The icon has no width that depends on a font, and the state
 * is still announced through the accessibility label ("Mostrar contraseña" /
 * "Ocultar contraseña"). The control sits inside the field and keeps a full
 * touch target.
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
          <Ionicons
            name={visible ? 'eye-off-outline' : 'eye-outline'}
            size={22}
            color={colors.text}
          />
        </Pressable>
      }
    />
  );
}

const styles = StyleSheet.create({
  toggle: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
});
