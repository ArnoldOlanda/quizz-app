import type { ComponentProps } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/constants/theme';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

interface StatChipProps {
  icon: IoniconName;
  value: string | number;
  label: string;
}

export function StatChip({ icon, value, label }: StatChipProps) {
  return (
    <View style={styles.chip}>
      <Ionicons name={icon} size={14} color={Colors.onPrimary} />
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  value: {
    color: Colors.onPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  label: {
    color: Colors.onPrimary,
    fontSize: 12,
    opacity: 0.85,
  },
});
