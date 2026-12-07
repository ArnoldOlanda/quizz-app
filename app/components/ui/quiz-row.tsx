import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
} from '@/constants/design-system';
import { type Quiz } from '@/types';

import { DIFFICULTY_LABELS, DifficultyTag } from './difficulty-tag';

export interface QuizRowProps {
  /** Quiz rendered by the row. */
  quiz: Quiz;
  /** Called when the row is pressed. */
  onPress: () => void;
  /** Optional inline edit action, rendered as an icon button. */
  onEdit?: () => void;
  /** Optional inline delete action, rendered as an icon button. */
  onDelete?: () => void;
}

/**
 * Flat library row for a quiz.
 *
 * The row is a separator line with content, never a nested card: the name
 * carries the row, the difficulty uses the shared tag, and the metadata
 * stays secondary. The inline edit and delete actions are siblings of the row
 * pressable, so each keeps its own accessible name and never triggers the row.
 */
export function QuizRow({
  quiz,
  onPress,
  onEdit,
  onDelete,
}: QuizRowProps) {
  const [pressed, setPressed] = useState(false);

  const questionCount = quiz.questions?.length ?? 0;
  const difficultyLabel = DIFFICULTY_LABELS[quiz.difficulty];
  const categoryName = quiz.category?.name ?? null;
  const questionLabel = `${questionCount} ${
    questionCount === 1 ? 'pregunta' : 'preguntas'
  }`;

  const metadata = [
    categoryName,
    questionLabel,
  ]
    .filter((part): part is string => Boolean(part))
    .join(' · ');

  const accessibleName = [
    quiz.name,
    `Dificultad ${difficultyLabel}`,
    categoryName ? `Categoría ${categoryName}` : null,
    questionLabel,
  ]
    .filter((part): part is string => Boolean(part))
    .join('. ');

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibleName}
        onPress={onPress}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={[styles.main, pressed && styles.pressed]}
      >
        <View style={styles.titleRow}>
          <Text style={styles.name} numberOfLines={2}>
            {quiz.name}
          </Text>
          <DifficultyTag difficulty={quiz.difficulty} />
        </View>

        <Text style={styles.metadata} numberOfLines={1}>
          {metadata}
        </Text>
      </Pressable>

      {onEdit || onDelete ? (
        <View style={styles.actions}>
          {onEdit ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Editar ${quiz.name}`}
              onPress={onEdit}
              style={styles.action}
            >
              <Ionicons
                name="create-outline"
                size={20}
                color={colors.textMuted}
              />
            </Pressable>
          ) : null}

          {onDelete ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Eliminar ${quiz.name}`}
              onPress={onDelete}
              style={styles.action}
            >
              <Ionicons
                name="trash-outline"
                size={20}
                color={colors.danger}
              />
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  main: {
    flex: 1,
    gap: spacing.xs,
    minHeight: 44,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  name: {
    flexShrink: 1,
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.body,
    color: colors.text,
  },
  metadata: {
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.caption,
    color: colors.textSubtle,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  action: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
