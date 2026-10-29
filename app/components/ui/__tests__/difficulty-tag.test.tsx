import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import {
  colors,
  fontFamilies,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';
import { Difficulty } from '@/types';

import { DifficultyTag } from '../difficulty-tag';

type Rgb = { r: number; g: number; b: number };

function hexToRgb(hex: string): Rgb {
  const value = hex.replace('#', '');
  const full =
    value.length === 3
      ? value
          .split('')
          .map((char) => char + char)
          .join('')
      : value;

  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function channelLuminance(channel: number): number {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b)
  );
}

function contrastRatio(a: string, b: string): number {
  const first = relativeLuminance(a);
  const second = relativeLuminance(b);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

const CASES: {
  difficulty: Difficulty;
  label: string;
  surface: string;
  ink: string;
}[] = [
  {
    difficulty: Difficulty.EASY,
    label: 'Fácil',
    surface: colors.successSurface,
    ink: colors.success,
  },
  {
    difficulty: Difficulty.MEDIUM,
    label: 'Media',
    surface: colors.warningSurface,
    ink: colors.warning,
  },
  {
    difficulty: Difficulty.HARD,
    label: 'Difícil',
    surface: colors.dangerSurface,
    ink: colors.danger,
  },
];

function spokenLabel(label: string): string {
  return `Dificultad ${label.toLowerCase()}`;
}

describe('DifficultyTag', () => {
  it.each(CASES)(
    'writes the $difficulty label in sentence case',
    ({ difficulty, label }) => {
      const { getByText } = render(<DifficultyTag difficulty={difficulty} />);

      expect(getByText(label)).toBeTruthy();
      expect(label).not.toBe(label.toUpperCase());
      expect(label).toBe(
        label.charAt(0).toUpperCase() + label.slice(1).toLowerCase()
      );
    }
  );

  it.each(CASES)(
    'paints a pale status surface with readable ink for $difficulty',
    ({ difficulty, label, surface, ink }) => {
      const { getByLabelText, getByText } = render(
        <DifficultyTag difficulty={difficulty} />
      );

      const tagStyle = StyleSheet.flatten(
        getByLabelText(spokenLabel(label)).props.style
      ) ?? {};

      expect(tagStyle.backgroundColor).toBe(surface);
      expect(contrastRatio(ink, surface)).toBeGreaterThanOrEqual(4.5);

      const labelStyle = StyleSheet.flatten(getByText(label).props.style) ?? {};
      expect(labelStyle.color).toBe(ink);
    }
  );

  it.each(CASES)(
    'keeps the $difficulty tag compact instead of a pill',
    ({ difficulty, label }) => {
      const { getByLabelText } = render(<DifficultyTag difficulty={difficulty} />);

      const tagStyle = StyleSheet.flatten(
        getByLabelText(spokenLabel(label)).props.style
      ) ?? {};

      expect(Object.values(radii)).toContain(tagStyle.borderRadius);
      expect(tagStyle.borderRadius).toBeLessThan(999);
      expect(tagStyle.paddingVertical).toBeLessThanOrEqual(spacing.sm);
      expect(tagStyle.paddingHorizontal).toBeLessThanOrEqual(spacing.md);
    }
  );

  it.each(CASES)(
    'sets the $difficulty label without uppercase tracking',
    ({ difficulty, label }) => {
      const { getByText } = render(<DifficultyTag difficulty={difficulty} />);

      const labelStyle = StyleSheet.flatten(getByText(label).props.style) ?? {};

      expect(labelStyle.textTransform).not.toBe('uppercase');
      expect(labelStyle.letterSpacing ?? 0).toBeLessThanOrEqual(0);
      expect(Object.values(fontFamilies)).toContain(labelStyle.fontFamily);
      expect(Object.values(fontWeights)).toContain(labelStyle.fontWeight);
    }
  );

  it.each(CASES)(
    'announces the $difficulty level to assistive technology',
    ({ difficulty, label }) => {
      const { getByRole } = render(<DifficultyTag difficulty={difficulty} />);

      expect(getByRole('text', { name: spokenLabel(label) })).toBeTruthy();
    }
  );
});
