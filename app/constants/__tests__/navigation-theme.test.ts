import { DarkTheme } from '@react-navigation/native';

import * as tokens from '../../constants/design-system';
import { navigationTheme } from '../../theme/navigation';

describe('navigation theme', () => {
  it('is a dark theme', () => {
    expect(navigationTheme.dark).toBe(true);
  });

  it('covers every React Navigation theme color slot', () => {
    expect(Object.keys(navigationTheme.colors)).toEqual(
      Object.keys(DarkTheme.colors)
    );
  });

  it('maps the ground onto the true-black canvas', () => {
    expect(navigationTheme.colors.background).toBe(tokens.colors.canvas);
    expect(navigationTheme.colors.card).toBe(tokens.colors.surface);
  });

  it('maps emphasis onto the amber accent', () => {
    expect(navigationTheme.colors.primary).toBe(tokens.colors.accent);
    expect(navigationTheme.colors.notification).toBe(tokens.colors.accent);
  });

  it('maps text and borders onto their semantic roles', () => {
    expect(navigationTheme.colors.text).toBe(tokens.colors.text);
    expect(navigationTheme.colors.border).toBe(tokens.colors.border);
  });

  it('only uses colors declared by the token module', () => {
    const declared = Object.values(tokens.colors);

    for (const value of Object.values(navigationTheme.colors)) {
      expect(declared).toContain(value);
    }
  });

  it('sets the navigation type scale on the bundled typeface', () => {
    expect(navigationTheme.fonts.regular).toEqual({
      fontFamily: tokens.fontFamilies.regular,
      fontWeight: tokens.fontWeights.regular,
    });
    expect(navigationTheme.fonts.medium).toEqual({
      fontFamily: tokens.fontFamilies.medium,
      fontWeight: tokens.fontWeights.medium,
    });
    expect(navigationTheme.fonts.bold).toEqual({
      fontFamily: tokens.fontFamilies.semibold,
      fontWeight: tokens.fontWeights.semibold,
    });
    expect(navigationTheme.fonts.heavy).toEqual({
      fontFamily: tokens.fontFamilies.semibold,
      fontWeight: tokens.fontWeights.semibold,
    });
  });
});
