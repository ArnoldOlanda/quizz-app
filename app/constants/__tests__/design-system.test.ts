import * as tokens from '../design-system';
import { Colors } from '../theme';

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

function hue(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  if (delta === 0) {
    return 0;
  }

  let result: number;
  if (max === r) {
    result = ((g - b) / delta) % 6;
  } else if (max === g) {
    result = (b - r) / delta + 2;
  } else {
    result = (r - g) / delta + 4;
  }

  const degrees = result * 60;
  return degrees < 0 ? degrees + 360 : degrees;
}

function saturation(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);

  if (max === 0) {
    return 0;
  }

  return (max - min) / max;
}

const LEGACY_COLOR_VALUES = {
  background: '#444444',
  surface: '#3A3A3A',
  surfaceMuted: '#2F2F2F',
  border: '#555555',
  borderStrong: '#666666',
  text: '#EDEDED',
  textMuted: '#A0A0A0',
  textInverse: '#1A1A1A',
  icon: '#A0A0A0',
  iconActive: '#EDEDED',
  primary: '#4DA3D9',
  primaryPressed: '#3A8FBE',
  onPrimary: '#FFFFFF',
  accent: '#8B5CF6',
  accentPressed: '#7C4DEF',
  onAccent: '#FFFFFF',
  tabActive: '#4DA3D9',
  tabInactive: '#888888',
  tabBarBorder: '#555555',
  danger: '#F87171',
  dangerBackground: '#3A2A2A',
  success: '#34D399',
  successBackground: '#1F3A2E',
  warning: '#FBBF24',
  warningBackground: '#3A3320',
  info: '#4DA3D9',
  infoBackground: '#1F2E3A',
  overlay: 'rgba(0,0,0,0.6)',
} as const;

const NEUTRAL_ROLES = [
  'canvas',
  'surface',
  'surfaceRaised',
  'border',
  'borderStrong',
  'text',
  'textMuted',
  'textSubtle',
  'icon',
] as const;

describe('design tokens — ground and surfaces', () => {
  it('uses true black as the canvas ground', () => {
    expect(tokens.colors.canvas).toBe('#000000');
  });

  it('keeps raised surfaces near-black', () => {
    const surfaces = [tokens.colors.surface, tokens.colors.surfaceRaised];

    for (const surface of surfaces) {
      const { r, g, b } = hexToRgb(surface);
      expect(Math.max(r, g, b)).toBeLessThan(0x20);
      expect(Math.min(r, g, b)).toBeGreaterThan(0x00);
    }
  });

  it('expresses elevation as a lightness step instead of a resting shadow', () => {
    const canvas = relativeLuminance(tokens.colors.canvas);
    const surface = relativeLuminance(tokens.colors.surface);
    const raised = relativeLuminance(tokens.colors.surfaceRaised);

    expect(surface).toBeGreaterThan(canvas);
    expect(raised).toBeGreaterThan(surface);
  });
});

describe('design tokens — accent', () => {
  it('uses a single warm amber accent for live-round emphasis', () => {
    expect(hue(tokens.colors.accent)).toBeGreaterThanOrEqual(20);
    expect(hue(tokens.colors.accent)).toBeLessThanOrEqual(60);
    expect(saturation(tokens.colors.accent)).toBeGreaterThanOrEqual(0.6);
  });

  it('keeps the neutral palette free of saturated color', () => {
    for (const role of NEUTRAL_ROLES) {
      expect(saturation(tokens.colors[role])).toBeLessThan(0.25);
    }
  });

  it('keeps the accent distinct from every status role', () => {
    expect(tokens.colors.accent).not.toBe(tokens.colors.success);
    expect(tokens.colors.accent).not.toBe(tokens.colors.danger);
    expect(tokens.colors.accent).not.toBe(tokens.colors.warning);
  });

  it('keeps the accent readable when it carries text', () => {
    expect(contrastRatio(tokens.colors.onAccent, tokens.colors.accent)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('design tokens — text tiers', () => {
  it('orders the text tiers by readability', () => {
    const primary = relativeLuminance(tokens.colors.text);
    const secondary = relativeLuminance(tokens.colors.textMuted);
    const tertiary = relativeLuminance(tokens.colors.textSubtle);

    expect(primary).toBeGreaterThan(secondary);
    expect(secondary).toBeGreaterThan(tertiary);
  });

  it('keeps every text tier readable on the black ground', () => {
    expect(contrastRatio(tokens.colors.text, tokens.colors.canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.colors.textMuted, tokens.colors.canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.colors.textSubtle, tokens.colors.surfaceRaised)).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps white-on-black primary controls readable', () => {
    expect(tokens.colors.primary).toBe('#FFFFFF');
    expect(contrastRatio(tokens.colors.onPrimary, tokens.colors.primary)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('design tokens — status roles', () => {
  it('defines distinct success, danger and warning roles', () => {
    const statuses = [
      tokens.colors.success,
      tokens.colors.danger,
      tokens.colors.warning,
    ];

    expect(new Set(statuses).size).toBe(3);
  });

  it('assigns each status role a hue that reads as its meaning', () => {
    expect(hue(tokens.colors.success)).toBeGreaterThanOrEqual(90);
    expect(hue(tokens.colors.success)).toBeLessThanOrEqual(170);

    const dangerHue = hue(tokens.colors.danger);
    expect(dangerHue >= 340 || dangerHue <= 20).toBe(true);

    expect(hue(tokens.colors.warning)).toBeGreaterThanOrEqual(40);
    expect(hue(tokens.colors.warning)).toBeLessThanOrEqual(70);
  });

  it('keeps the warning hue apart from the amber accent', () => {
    expect(
      Math.abs(hue(tokens.colors.warning) - hue(tokens.colors.accent))
    ).toBeGreaterThanOrEqual(8);
  });

  it('pairs every status role with a quiet near-black surface', () => {
    const pairs = [
      [tokens.colors.success, tokens.colors.successSurface],
      [tokens.colors.danger, tokens.colors.dangerSurface],
      [tokens.colors.warning, tokens.colors.warningSurface],
    ] as const;

    for (const [role, surface] of pairs) {
      expect(relativeLuminance(surface)).toBeLessThan(relativeLuminance(role));
      expect(contrastRatio(role, surface)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('design tokens — spacing', () => {
  it('uses a 4px spacing scale', () => {
    for (const value of Object.values(tokens.spacing)) {
      expect(value % 4).toBe(0);
    }
  });

  it('increases strictly along the scale', () => {
    const values = Object.values(tokens.spacing);

    for (let index = 1; index < values.length; index += 1) {
      expect(values[index]).toBeGreaterThan(values[index - 1]);
    }
  });

  it('starts the scale at zero', () => {
    expect(tokens.spacing.none).toBe(0);
  });
});

describe('design tokens — radii', () => {
  it('limits radii to 8, 12 and 16', () => {
    expect(Object.values(tokens.radii)).toEqual([8, 12, 16]);
  });

  it('exposes exactly three radius roles', () => {
    expect(Object.keys(tokens.radii)).toEqual(['sm', 'md', 'lg']);
  });
});

describe('design tokens — type scale', () => {
  it('stays compact', () => {
    const values = Object.values(tokens.fontSizes);

    expect(Math.min(...values)).toBeGreaterThanOrEqual(12);
    expect(Math.max(...values)).toBeLessThanOrEqual(32);
  });

  it('increases strictly from caption to display', () => {
    const { caption, label, body, heading, title, display } = tokens.fontSizes;

    expect(caption).toBeLessThan(label);
    expect(label).toBeLessThan(body);
    expect(body).toBeLessThan(heading);
    expect(heading).toBeLessThan(title);
    expect(title).toBeLessThan(display);
  });

  it('exposes the bundled typeface at 400, 500 and 600', () => {
    expect(tokens.fontFamilies).toEqual({
      regular: 'SpaceGrotesk_400Regular',
      medium: 'SpaceGrotesk_500Medium',
      semibold: 'SpaceGrotesk_600SemiBold',
    });
    expect(tokens.fontWeights).toEqual({
      regular: '400',
      medium: '500',
      semibold: '600',
    });
  });
});

describe('design tokens — legacy compatibility surface', () => {
  it('keeps the legacy Colors export available with its original keys', () => {
    expect(Object.keys(Colors)).toEqual(Object.keys(LEGACY_COLOR_VALUES));
  });

  it('keeps every legacy value byte-identical to the pre-refactor palette', () => {
    expect(Colors).toEqual(LEGACY_COLOR_VALUES);
  });

  it('serves the legacy export from the token module', () => {
    expect(Colors).toBe(tokens.legacyColors);
  });
});
