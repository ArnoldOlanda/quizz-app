import { StyleSheet, Text, View } from 'react-native';

import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
} from '@/constants/design-system';

/**
 * Share of the time limit that still counts as comfortable. Below it the rail
 * signals the time pressure with a written sign, not with color alone.
 */
const URGENT_RATIO = 0.25;

export interface RondaRailProps {
  /** 1-based index of the question being answered. */
  currentQuestion: number;
  /** Number of questions in the round. */
  totalQuestions: number;
  /** Seconds left for the current question. */
  remainingSeconds: number;
  /** Seconds allowed for each question. */
  timeLimitSeconds: number;
  /** Test hook for the root element. */
  testID?: string;
}

/** Formats a duration as `m:ss`, clamped at zero. */
function formatClock(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function pluralizeSeconds(seconds: number): string {
  return `${seconds} ${seconds === 1 ? 'segundo' : 'segundos'}`;
}

/**
 * RondaRail — the signature control of the live round and of solo practice.
 *
 * It is one continuous rail: the round position, the progress of the current
 * question and the remaining time share a single reading, with no icon
 * container and no dashboard card around them. The amber accent is reserved
 * for the current progress, and the time pressure is spelled out so the
 * meaning survives without color.
 */
export function RondaRail({
  currentQuestion,
  totalQuestions,
  remainingSeconds,
  timeLimitSeconds,
  testID,
}: RondaRailProps) {
  const hasQuestions = totalQuestions > 0;
  const safeTotal = Math.max(0, totalQuestions);
  const safeCurrent = hasQuestions
    ? Math.min(Math.max(currentQuestion, 1), safeTotal)
    : 0;
  const progressRatio = hasQuestions
    ? Math.min(Math.max(safeCurrent / safeTotal, 0), 1)
    : 0;

  const hasLimit = timeLimitSeconds > 0;
  const safeRemaining = Math.max(0, Math.floor(remainingSeconds));
  const safeLimit = Math.max(0, Math.floor(timeLimitSeconds));
  const isUrgent = hasLimit && safeRemaining <= safeLimit * URGENT_RATIO;

  const progressLabel = hasQuestions
    ? `Pregunta ${safeCurrent} de ${safeTotal}`
    : 'Sin preguntas';

  const timeValue = formatClock(safeRemaining);
  const limitValue = formatClock(safeLimit);
  const timeAccessibilityLabel = hasLimit
    ? `${isUrgent ? 'Últimos' : 'Quedan'} ${pluralizeSeconds(
        safeRemaining
      )} de ${pluralizeSeconds(safeLimit)}`
    : 'Sin límite de tiempo';

  return (
    <View style={styles.rail} testID={testID}>
      <View style={styles.headerRow}>
        <Text style={styles.progressLabel}>{progressLabel}</Text>

        <Text
          style={[styles.time, isUrgent && styles.timeUrgent]}
          accessibilityLabel={timeAccessibilityLabel}
        >
          {isUrgent ? <Text style={styles.urgentWord}>Últimos </Text> : null}
          {hasLimit ? timeValue : 'Sin límite'}
          {hasLimit ? (
            <Text style={styles.limit}> de {limitValue}</Text>
          ) : null}
        </Text>
      </View>

      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Progreso de la ronda"
        accessibilityValue={{ min: 0, max: safeTotal, now: safeCurrent }}
        style={styles.track}
      >
        <View
          testID="ronda-rail-fill"
          style={[styles.fill, { width: `${progressRatio * 100}%` }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    width: '100%',
    gap: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  progressLabel: {
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
    color: colors.textMuted,
  },
  time: {
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
    color: colors.text,
  },
  timeUrgent: {
    color: colors.danger,
  },
  urgentWord: {
    color: colors.danger,
  },
  limit: {
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    color: colors.textSubtle,
  },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
});
