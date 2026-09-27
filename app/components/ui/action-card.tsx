import type { ComponentProps, ReactNode } from 'react';
import { Pressable, View, Text, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/constants/theme';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

interface ActionCardProps {
  icon: IoniconName;
  title: string;
  subtitle?: string;
  color: string;
  textColor?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

export function ActionCard({
  icon,
  title,
  subtitle,
  color,
  textColor,
  onPress,
  style,
}: ActionCardProps): ReactNode {
  const fg = textColor ?? Colors.onPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: color },
        style,
        pressed && styles.cardPressed,
      ]}
    >
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={26} color={fg} />
      </View>
      <View style={styles.textWrap}>
        <Text style={[styles.title, { color: fg }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: fg }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={fg} style={styles.chevron} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 3,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
    opacity: 0.85,
  },
  chevron: {
    opacity: 0.7,
  },
});
