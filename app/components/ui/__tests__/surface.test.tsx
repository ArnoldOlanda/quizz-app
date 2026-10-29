import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';

import { Surface } from '../surface';
import { colors, radii } from '@/constants/design-system';

function styleOf(element: ReactTestInstance): TextStyle {
  return StyleSheet.flatten(element.props.style as StyleProp<TextStyle>) as TextStyle;
}

describe('Surface', () => {
  it('renders its children', () => {
    render(
      <Surface>
        <Surface testID="inner">
          <Text>Content</Text>
        </Surface>
      </Surface>
    );

    expect(screen.getByText('Content')).toBeTruthy();
    expect(screen.getByTestId('inner')).toBeTruthy();
  });

  it('steps lightness between the default and the raised tone', () => {
    render(
      <>
        <Surface testID="default">Default</Surface>
        <Surface testID="raised" tone="raised">
          Raised
        </Surface>
      </>
    );

    expect(styleOf(screen.getByTestId('default')).backgroundColor).toBe(colors.surface);
    expect(styleOf(screen.getByTestId('raised')).backgroundColor).toBe(colors.surfaceRaised);
  });

  it('uses the quiet accent zone for the accent tone', () => {
    render(
      <Surface testID="accent" tone="accent">
        Accent
      </Surface>
    );

    expect(styleOf(screen.getByTestId('accent')).backgroundColor).toBe(colors.accentSurface);
  });

  it('expresses elevation as a lightness step, never as a shadow or a border', () => {
    render(
      <Surface testID="surface" tone="raised">
        Content
      </Surface>
    );

    const style = styleOf(screen.getByTestId('surface'));

    expect(style.shadowColor).toBeUndefined();
    expect(style.shadowOpacity).toBeUndefined();
    expect(style.shadowRadius).toBeUndefined();
    expect(style.elevation).toBeUndefined();
    expect(style.borderWidth).toBeUndefined();
    expect(style.borderColor).toBeUndefined();
  });

  it('keeps the radius inside the card scale', () => {
    render(
      <Surface testID="surface">
        Content
      </Surface>
    );

    expect(styleOf(screen.getByTestId('surface')).borderRadius).toBe(radii.md);
  });

  it('merges an optional style without losing the tone', () => {
    render(
      <Surface testID="surface" style={{ paddingHorizontal: 4 }}>
        Content
      </Surface>
    );

    const style = styleOf(screen.getByTestId('surface'));

    expect(style.paddingHorizontal).toBe(4);
    expect(style.backgroundColor).toBe(colors.surface);
  });
});
