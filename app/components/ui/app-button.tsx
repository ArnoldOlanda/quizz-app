import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';

/**
 * Generic control primitives for the "Mesa de ronda" direction.
 *
 * The button inverts to white-on-black for its primary variant, keeps the
 * 8px control radius, and never wraps an icon in a colored square. Elevation
 * comes from lightness, so the secondary and danger variants sit on quiet
 * near-black surfaces instead of a resting shadow.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export type AppButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type AppButtonSize = 'small' | 'medium';

export interface AppButtonProps {
  /** Visible label of the control. */
  label: string;
  /** Called when the control is pressed while it is enabled and idle. */
  onPress: () => void;
  /** Visual weight of the control. Defaults to `primary`. */
  variant?: AppButtonVariant;
  /** Control height. Defaults to `medium`. */
  size?: AppButtonSize;
  /** Optional leading icon. */
  icon?: IoniconName;
  /** Optional trailing icon. */
  trailingIcon?: IoniconName;
  /** Blocks presses and reports the disabled state. */
  disabled?: boolean;
  /** Reports the busy state and blocks presses. */
  loading?: boolean;
  /** Stretches the control to the width of its parent. */
  fullWidth?: boolean;
  /** Accessible name. Defaults to the visible label. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

type VariantTokens = {
  container: ViewStyle;
  content: string;
};

type SizeTokens = {
  minHeight: number;
  paddingHorizontal: number;
  fontSize: number;
  iconSize: number;
};

const VARIANT_TOKENS: Record<AppButtonVariant, VariantTokens> = {
  primary: {
    container: { backgroundColor: colors.primary },
    content: colors.onPrimary,
  },
  secondary: {
    container: {
      backgroundColor: colors.surfaceRaised,
      borderWidth: 1,
      borderColor: colors.border,
    },
    content: colors.text,
  },
  ghost: {
    container: {},
    content: colors.textMuted,
  },
  danger: {
    container: {
      backgroundColor: colors.dangerSurface,
      borderWidth: 1,
      borderColor: colors.danger,
    },
    content: colors.danger,
  },
};

const SIZE_TOKENS: Record<AppButtonSize, SizeTokens> = {
  small: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    fontSize: fontSizes.label,
    iconSize: 16,
  },
  medium: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    fontSize: fontSizes.body,
    iconSize: 18,
  },
};

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  size = 'medium',
  icon,
  trailingIcon,
  disabled = false,
  loading = false,
  fullWidth = false,
  accessibilityLabel,
  style,
  testID,
}: AppButtonProps): ReactNode {
  const [pressed, setPressed] = useState(false);

  const isDisabled = disabled || loading;
  const variantTokens = VARIANT_TOKENS[variant];
  const sizeTokens = SIZE_TOKENS[size];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      testID={testID}
      style={[
        styles.base,
        {
          borderRadius: radii.sm,
          minHeight: sizeTokens.minHeight,
          paddingHorizontal: sizeTokens.paddingHorizontal,
        },
        variantTokens.container,
        fullWidth ? styles.fullWidth : null,
        pressed && !isDisabled ? styles.pressed : null,
        isDisabled ? styles.disabled : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={variantTokens.content} />
      ) : null}

      {!loading && icon ? (
        <Ionicons name={icon} size={sizeTokens.iconSize} color={variantTokens.content} />
      ) : null}

      <Text
        numberOfLines={1}
        style={[
          styles.label,
          { color: variantTokens.content, fontSize: sizeTokens.fontSize },
        ]}
      >
        {label}
      </Text>

      {!loading && trailingIcon ? (
        <Ionicons
          name={trailingIcon}
          size={sizeTokens.iconSize}
          color={variantTokens.content}
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  fullWidth: {
    width: '100%',
    alignSelf: 'stretch',
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  disabled: {
    opacity: 0.45,
  },
  label: {
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    textAlign: 'center',
  },
});
