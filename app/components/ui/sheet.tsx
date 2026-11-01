import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';

import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';

/**
 * Shared chrome for the app's bottom sheets.
 *
 * The repository carried the sheet chrome twice — once in the AI generation
 * sheet and once in the quiz picker — and the authoring phase adds two more
 * sheets. The chrome lives here once: the near-black surface with the
 * hairline top edge, the handle, the backdrop that closes on a press and the
 * header that names the sheet and offers the written close action.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

/** The surface every sheet is painted with: the desk surface and the radius. */
export const sheetSurfaceStyle = {
  backgroundColor: colors.surface,
  borderTopLeftRadius: radii.lg,
  borderTopRightRadius: radii.lg,
} as const;

/** The drag handle every sheet shows. */
export const sheetHandleStyle = {
  backgroundColor: colors.borderStrong,
  width: 40,
} as const;

/**
 * The sheet body needs an explicit height: with `flex: 1` the scrollable
 * does not resolve against the animated sheet height and the content cannot
 * be scrolled (gorhom/react-native-bottom-sheet#2559).
 */
export const sheetContentStyle = {
  height: '100%',
} as const;

/** The backdrop every sheet shows: a press outside the sheet closes it. */
export function SheetBackdrop(props: BottomSheetBackdropProps): ReactNode {
  return (
    <BottomSheetBackdrop
      {...props}
      appearsOnIndex={0}
      disappearsOnIndex={-1}
      pressBehavior="close"
    />
  );
}

export interface SheetHeaderProps {
  /** What the sheet is doing. */
  title: string;
  /** The one line that says what the sheet expects. */
  subtitle?: string;
  /** The written close action. */
  onClose: () => void;
  testID?: string;
}

/**
 * Header of a sheet: the title, the subtitle and the close control.
 *
 * The close control is a raised surface with an accessible name, so the
 * action is never carried by the glyph alone.
 */
export function SheetHeader({
  title,
  subtitle,
  onClose,
  testID,
}: SheetHeaderProps): ReactNode {
  return (
    <View style={styles.header} testID={testID}>
      <View style={styles.headerText}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? (
          <Text style={styles.subtitle} testID="sheet-subtitle">
            {subtitle}
          </Text>
        ) : null}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cerrar"
        onPress={onClose}
        style={({ pressed }) => [
          styles.closeButton,
          pressed && styles.closeButtonPressed,
        ]}
      >
        <Ionicons name="close" size={20} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexShrink: 0,
  },
  headerText: {
    flex: 1,
    paddingRight: spacing.md,
  },
  title: {
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.heading,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
  },
  closeButtonPressed: {
    opacity: 0.7,
  },
});
