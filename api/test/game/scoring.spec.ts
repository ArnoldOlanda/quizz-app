import { calculatePoints } from 'src/game/scoring';

describe('calculatePoints', () => {
  it('awards the base points plus the speed bonus for a correct answer', () => {
    expect(calculatePoints(true, 1000)).toBe(1450);
  });

  it('awards zero points for an incorrect answer', () => {
    expect(calculatePoints(false, 1000)).toBe(0);
  });

  it('gives more points to a faster answer', () => {
    expect(calculatePoints(true, 1000)).toBeGreaterThan(
      calculatePoints(true, 5000),
    );
  });

  it('keeps the base points once the speed bonus is gone', () => {
    expect(calculatePoints(true, 20000)).toBe(1000);
  });

  it('rounds to whole points', () => {
    expect(calculatePoints(true, 1001)).toBe(Math.round(1500 - 1001 / 20));
  });
});
