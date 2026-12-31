import type { ReactNode } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';
import { useConfirmStore } from '@/stores/confirm.store';
import { AppButton } from './app-button';

/**
 * Blocking confirmation modal, driven by `confirm()` (see `confirm.store.ts`).
 *
 * It is a centered modal, not a bottom sheet: the question must be answered
 * before anything else happens, so a tap on the scrim does not dismiss it.
 * The Android back button counts as cancelling.
 *
 * Mounted once in the root layout.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */
export function ConfirmDialog(): ReactNode {
  const request = useConfirmStore((s) => s.request);
  const resolve = useConfirmStore((s) => s.resolve);

  return (
    <Modal
      testID="confirm-dialog"
      transparent
      animationType="fade"
      visible={request !== null}
      statusBarTranslucent
      onRequestClose={() => resolve(false)}
    >
      {request ? (
        <View style={styles.scrim}>
          <View
            accessibilityViewIsModal
            accessibilityRole="alert"
            style={styles.dialog}
          >
            <Text accessibilityRole="header" style={styles.title}>
              {request.title}
            </Text>
            <Text style={styles.message}>{request.message}</Text>

            <View style={styles.actions}>
              <AppButton
                label={request.cancelLabel}
                variant="secondary"
                onPress={() => resolve(false)}
                style={styles.action}
              />
              <AppButton
                label={request.confirmLabel}
                variant={request.destructive ? 'danger' : 'primary'}
                onPress={() => resolve(true)}
                style={styles.action}
              />
            </View>
          </View>
        </View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  dialog: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  title: {
    color: colors.text,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.heading,
  },
  message: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.body,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  action: {
    flex: 1,
  },
});
