import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';
import { useToastStore, type Toast, type ToastTone } from '@/stores/toast.store';

/**
 * Renders the toast queue above the whole app.
 *
 * Follows the status-note language of the "Mesa de ronda" direction: a
 * written sentence on a status surface, no icon and no border. It sits at
 * the top, under the status bar, and does not take touches outside itself.
 *
 * Mounted once in the root layout.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

const TONE_TOKENS: Record<ToastTone, { surface: string; text: string }> = {
  danger: { surface: colors.dangerSurface, text: colors.danger },
  success: { surface: colors.successSurface, text: colors.success },
  info: { surface: colors.surfaceRaised, text: colors.text },
};

export function ToastHost(): ReactNode {
  const toasts = useToastStore((s) => s.toasts);
  const insets = useSafeAreaInsets();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <View
      testID="toast-host"
      pointerEvents="box-none"
      style={[styles.host, { top: insets.top + spacing.sm }]}
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </View>
  );
}

function ToastItem({ toast }: { toast: Toast }): ReactNode {
  const dismiss = useToastStore((s) => s.dismiss);
  const [entrance] = useState(() => new Animated.Value(0));
  const tokens = TONE_TOKENS[toast.tone];

  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 160,
      useNativeDriver: true,
    }).start();
  }, [entrance]);

  useEffect(() => {
    if (toast.duration === null) {
      return;
    }
    const timer = setTimeout(() => dismiss(toast.id), toast.duration);
    return () => clearTimeout(timer);
  }, [dismiss, toast.id, toast.duration]);

  return (
    <Animated.View
      style={{
        opacity: entrance,
        transform: [
          {
            translateY: entrance.interpolate({
              inputRange: [0, 1],
              outputRange: [-spacing.md, 0],
            }),
          },
        ],
      }}
    >
      <Pressable
        accessibilityRole={toast.tone === 'danger' ? 'alert' : undefined}
        accessibilityLiveRegion={toast.tone === 'danger' ? 'assertive' : 'polite'}
        accessibilityHint="Toca para cerrar"
        onPress={() => dismiss(toast.id)}
        style={[styles.toast, { backgroundColor: tokens.surface }]}
      >
        {toast.title ? (
          <Text style={[styles.title, { color: tokens.text }]}>{toast.title}</Text>
        ) : null}
        <Text
          style={[
            styles.message,
            { color: toast.title ? colors.textMuted : tokens.text },
          ]}
        >
          {toast.message}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    gap: spacing.sm,
    zIndex: 1000,
    elevation: 1000,
  },
  toast: {
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
  },
  title: {
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.label,
  },
  message: {
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.label,
  },
});
