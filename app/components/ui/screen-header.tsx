import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
} from '@/constants/design-system';

/**
 * Screen header for the "Mesa de ronda" direction.
 *
 * A compact title on the app ground with room for one action. It reserves the
 * top safe-area inset instead of a hardcoded padding, and it never becomes a
 * hero slab, an eyebrow, or an oversized greeting.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export interface ScreenHeaderProps {
  /** Compact screen title. */
  title: string;
  /** Optional supporting copy under the title. */
  subtitle?: string;
  /** Optional trailing action. */
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function ScreenHeader({
  title,
  subtitle,
  action,
  style,
  testID,
}: ScreenHeaderProps): ReactNode {
  const insets = useSafeAreaInsets();

  return (
    <View
      testID={testID}
      style={[styles.container, { paddingTop: insets.top }, style]}
    >
      <View style={styles.row}>
        <View style={styles.textColumn}>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>

          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>

        {action ? <View style={styles.action}>{action}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.canvas,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  textColumn: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.title,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.label,
  },
  action: {
    flexShrink: 0,
  },
});
