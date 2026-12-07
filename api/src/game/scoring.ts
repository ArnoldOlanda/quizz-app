const BASE_POINTS = 1000;
const MAX_SPEED_BONUS = 500;
const SPEED_BONUS_DECAY_MS_PER_POINT = 20;

/**
 * Single source of truth for the points a player earns on one answer:
 * the base points plus a speed bonus (up to 500) that decays with the
 * response time in milliseconds. An incorrect answer earns nothing.
 */
export function calculatePoints(isCorrect: boolean, responseTimeMs: number): number {
  if (!isCorrect) {
    return 0;
  }
  const speedBonus = Math.max(
    0,
    MAX_SPEED_BONUS - responseTimeMs / SPEED_BONUS_DECAY_MS_PER_POINT,
  );
  return Math.round(BASE_POINTS + speedBonus);
}
