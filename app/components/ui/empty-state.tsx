import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
} from '@/constants/design-system';

/**
 * Empty state for the "Mesa de ronda" direction.
 *
 * It states what is missing and what to do next. It deliberately carries no
 * icon bubble: a generic glyph in a colored square says nothing about the
 * round, the library, or the room.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export interface EmptyStateProps {
  /** What is missing, in the product's own words. */
  title: string;
  /** Optional supporting copy. */
  description?: ReactNode;
  /** Optional written status, shown between the copy and the action. */
  note?: ReactNode;
  /** Optional next action. */
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function EmptyState({
  title,
  description,
  note,
  action,
  style,
  testID,
}: EmptyStateProps): ReactNode {
  return (
    <View testID={testID} style={[styles.container, style]}>
      <Text style={styles.title}>{title}</Text>

      {description ? <Text style={styles.description}>{description}</Text> : null}

      {note ? <View style={styles.note}>{note}</View> : null}

      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  title: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.heading,
    textAlign: 'center',
  },
  description: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
    textAlign: 'center',
  },
  action: {
    marginTop: spacing.md,
  },
  note: {
    width: '100%',
  },
});
