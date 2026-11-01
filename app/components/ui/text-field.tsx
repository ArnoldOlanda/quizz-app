import { useState, type ReactNode } from 'react';

import { useBottomSheetInternal } from '@gorhom/bottom-sheet';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type NativeSyntheticEvent,
  type StyleProp,
  type TargetedEvent,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';

/**
 * Labelled text field for the "Mesa de ronda" direction.
 *
 * The label stays visible above the field — it never floats into the input —
 * and the error message sits right under the field while being announced with
 * it. Focus and error are told apart by border color, not by a decoration.
 *
 * Inside a bottom sheet the field reports its focus to the sheet, and that
 * is what makes the sheet give the keyboard its room: the sheet's keyboard
 * animation waits for the focused input before it moves. Outside a sheet
 * there is nothing to report to.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export interface TextFieldProps extends TextInputProps {
  /** Visible label shown above the field. */
  label: string;
  /** Error message. Replaces the helper text while present. */
  error?: string;
  /** Supporting copy shown while the field is valid. */
  helperText?: string;
  /** Style of the field wrapper. */
  containerStyle?: StyleProp<ViewStyle>;
  /** Optional node rendered inside the field, on its trailing edge. */
  trailing?: ReactNode;
  testID?: string;
}

export function TextField({
  label,
  error,
  helperText,
  containerStyle,
  style,
  onFocus,
  onBlur,
  accessibilityLabel,
  accessibilityHint,
  trailing,
  testID,
  ...inputProps
}: TextFieldProps): ReactNode {
  const [focused, setFocused] = useState(false);

  // The sheet's internal context only exists inside a sheet.
  const sheetContext = useBottomSheetInternal(true);

  const hasError = Boolean(error);
  const borderColor = hasError
    ? colors.danger
    : focused
      ? colors.borderStrong
      : colors.border;

  const hint = [accessibilityHint, error].filter(Boolean).join('. ');

  const handleFocus = (event: NativeSyntheticEvent<TargetedEvent>) => {
    // The sheet learns which input has focus through this report, and the
    // sheet's keyboard animation waits for it before it moves.
    sheetContext?.animatedKeyboardState.set((state) => ({
      ...state,
      target: event.nativeEvent.target,
    }));

    setFocused(true);
    onFocus?.(event);
  };

  const field = (
    <TextInput
      {...inputProps}
      testID={testID}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={hint.length > 0 ? hint : undefined}
      placeholderTextColor={colors.textSubtle}
      onFocus={handleFocus}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={[
        styles.input,
        { borderColor },
        trailing ? styles.inputWithTrailing : null,
        style,
      ]}
    />
  );

  return (
    <View style={[styles.container, containerStyle]}>
      <Text style={styles.label}>{label}</Text>

      {trailing ? (
        <View style={styles.field}>
          {field}
          <View style={styles.trailing}>{trailing}</View>
        </View>
      ) : (
        field
      )}

      {hasError ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : helperText ? (
        <Text style={styles.helper}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  field: {
    position: 'relative',
  },
  trailing: {
    position: 'absolute',
    right: spacing.sm,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  inputWithTrailing: {
    paddingRight: 88,
  },
  label: {
    color: colors.textMuted,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
  },
  error: {
    color: colors.danger,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.caption,
  },
  helper: {
    color: colors.textSubtle,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.caption,
  },
});
