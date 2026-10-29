/**
 * Design tokens for the "Mesa de ronda" direction — phase-one visual foundation.
 *
 * This module is the single source of truth for color, spacing, radius, and
 * type values in the app. Feature code must consume these semantic roles
 * instead of hardcoding hex values.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 *   - true-black ground, near-black raised surfaces
 *   - one warm amber accent reserved for live-round and meaningful-data emphasis
 *   - white-on-black primary controls
 *   - elevation is a lightness step, never a resting shadow
 *   - radii limited to 8, 12 and 16
 *   - a single geometric grotesk with compact numerals (Space Grotesk)
 *
 * Scope: the app is dark-only in this phase and feature screens are migrated
 * in later phases. `legacyColors` below is the frozen pre-refactor palette
 * that still backs the not-yet-migrated screens through `@/constants/theme`.
 */

/**
 * Semantic color roles.
 *
 * The ground and surfaces are neutral and near-black; the only saturated warm
 * color in the product chrome is `accent`, reserved for the live round and
 * meaningful data. Status roles carry meaning and never decorate.
 */
export const colors = {
  /** True-black ground: the base plane of every screen. */
  canvas: '#000000',
  /** Near-black raised surface: cards, inputs, sheets, tab bars. */
  surface: '#0B0B0C',
  /** Second elevation step — a lightness step, not a shadow. */
  surfaceRaised: '#151518',
  /** Hairline separators and resting control edges. */
  border: '#232329',
  /** Stronger edge: focused or selected control outlines. */
  borderStrong: '#3B3B45',

  /** Primary text tier: headings and live copy. */
  text: '#F4F4F6',
  /** Secondary text tier: supporting copy and labels. */
  textMuted: '#A6A6B0',
  /** Tertiary text tier: hints and metadata. */
  textSubtle: '#858591',
  /** Text placed on an inverted (light) surface. */
  textInverse: '#0A0A0A',

  /** Default icon color. */
  icon: '#A6A6B0',
  /** Active or selected icon color. */
  iconActive: '#F4F4F6',

  /** Warm amber accent — the live round and meaningful data only. */
  accent: '#F5A524',
  /** Pressed state of an accent control. */
  accentPressed: '#C9821A',
  /** Quiet amber-tinted zone for accent emphasis. */
  accentSurface: '#231803',
  /** Text and icon color placed on the amber accent. */
  onAccent: '#0A0A0A',

  /** Primary controls are white-on-black. */
  primary: '#FFFFFF',
  /** Pressed state of a white primary control. */
  primaryPressed: '#DEDEE3',
  /** Text and icon color placed on the white primary control. */
  onPrimary: '#0A0A0A',

  /** Status roles. */
  success: '#3FC08A',
  successSurface: '#0C2419',
  danger: '#F2555A',
  dangerSurface: '#2A1013',
  /** Caution yellow, held apart from the amber accent by hue. */
  warning: '#D9C64E',
  warningSurface: '#262008',

  /** Modal scrim over the black ground. */
  overlay: 'rgba(0, 0, 0, 0.72)',
} as const;

/**
 * 4px spacing scale. Every step is a multiple of four so rhythm stays
 * consistent across screens.
 */
export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/** Card and control radii, limited to 8, 12 and 16. */
export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
} as const;

/** Compact type scale. */
export const fontSizes = {
  display: 32,
  title: 24,
  heading: 20,
  body: 16,
  label: 14,
  caption: 12,
} as const;

/**
 * Tracking values for the few places that need them.
 *
 * Letter spacing is never a style flourish: it exists for the room code,
 * whose characters are read aloud from a distance, and never for labels.
 */
export const letterSpacings = {
  /** Room code readout. */
  code: 4,
} as const;

/**
 * Font family tokens for the bundled Space Grotesk faces. The family names
 * match the keys registered with Expo Font in the app root layout.
 */
export const fontFamilies = {
  regular: 'SpaceGrotesk_400Regular',
  medium: 'SpaceGrotesk_500Medium',
  semibold: 'SpaceGrotesk_600SemiBold',
} as const;

/** Weights available for the bundled typeface. */
export const fontWeights = {
  regular: '400',
  medium: '500',
  semibold: '600',
} as const;

/**
 * Frozen pre-refactor palette.
 *
 * The screens that have not been migrated yet still read their colors from
 * `@/constants/theme`, which re-exports this object as `Colors`. Keeping the
 * values here — instead of in the screen-facing module — keeps every literal
 * color inside the token module. This palette is deleted once the remaining
 * screens are migrated to the semantic roles above.
 */
export const legacyColors = {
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
