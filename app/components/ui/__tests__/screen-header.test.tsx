import { render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { StyleSheet, type StyleProp, type TextStyle } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppButton } from '../app-button';
import { ScreenHeader } from '../screen-header';
import { colors, fontSizes } from '@/constants/design-system';

// The library ships its own Jest mock; it replaces the native provider with a
// plain context provider driven by `initialMetrics`.
jest.mock('react-native-safe-area-context', () => {
  const safeAreaMock = jest.requireActual<{ default: unknown }>(
    'react-native-safe-area-context/jest/mock'
  );

  return safeAreaMock.default;
});

const INSETS = { top: 47, right: 0, bottom: 34, left: 0 };

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: INSETS,
};

function renderHeader(header: ReactElement): ReturnType<typeof render> {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      {header}
    </SafeAreaProvider>
  );
}

function styleOf(element: ReactTestInstance): TextStyle {
  return StyleSheet.flatten(element.props.style as StyleProp<TextStyle>) as TextStyle;
}

describe('ScreenHeader', () => {
  it('reserves the top safe-area inset instead of a hardcoded padding', () => {
    renderHeader(<ScreenHeader testID="header" title="Library" />);

    expect(styleOf(screen.getByTestId('header')).paddingTop).toBe(INSETS.top);
  });

  it('renders the title and the optional subtitle', () => {
    renderHeader(<ScreenHeader title="Library" subtitle="Your quizzes" />);

    expect(screen.getByText('Library')).toBeTruthy();
    expect(screen.getByText('Your quizzes')).toBeTruthy();
  });

  it('renders the optional action', () => {
    renderHeader(
      <ScreenHeader
        title="Library"
        action={<AppButton label="New quiz" onPress={jest.fn()} size="small" />}
      />
    );

    expect(screen.getByRole('button', { name: 'New quiz' })).toBeTruthy();
  });

  it('names the title as the header for assistive technology', () => {
    renderHeader(<ScreenHeader title="Library" />);

    expect(screen.getByRole('header')).toHaveTextContent('Library');
  });

  it('keeps the title compact instead of a hero greeting', () => {
    renderHeader(<ScreenHeader title="Library" />);

    const title = styleOf(screen.getByText('Library'));

    expect(title.fontSize).toBeLessThanOrEqual(fontSizes.title);
    expect(title.fontSize).toBeGreaterThanOrEqual(fontSizes.heading);
  });

  it('sits on the app ground instead of building a hero slab', () => {
    renderHeader(<ScreenHeader testID="header" title="Library" />);

    const header = styleOf(screen.getByTestId('header'));

    expect(header.backgroundColor).toBe(colors.canvas);
    expect(header.borderWidth).toBeUndefined();
    expect(header.shadowOpacity).toBeUndefined();
  });
});
