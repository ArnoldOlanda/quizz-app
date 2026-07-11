import { Colors } from '@/constants/theme';

/**
 * Returns a color from the active dark palette.
 * The `light` prop is accepted for backward compatibility but ignored —
 * the app is dark-only by design.
 */
export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof typeof Colors
) {
  const colorFromProps = props.dark;

  if (colorFromProps) {
    return colorFromProps;
  }

  return Colors[colorName];
}