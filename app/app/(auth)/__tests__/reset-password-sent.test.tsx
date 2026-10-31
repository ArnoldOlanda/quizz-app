import fs from 'fs';
import path from 'path';

import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  StyleSheet,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ResetPasswordSentScreen from '../reset-password-sent';
import { colors } from '@/constants/design-system';

/**
 * The router is mocked so the suite drives the screen through its public
 * interface only: the navigation destination is the observable behavior.
 */
const mockRouterPush = jest.fn();

// The factory resolves the mocks lazily: the hoisted factory runs before the
// module-level bindings are assigned.
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ email: 'ada@example.com' }),
  router: {
    push: (...args: unknown[]) => mockRouterPush(...args),
    replace: (...args: unknown[]) => mockRouterPush(...args),
    back: (...args: unknown[]) => mockRouterPush(...args),
  },
}));

/**
 * The vector icon font loads asynchronously and schedules a React state
 * update after the test ends. The icons are decorative here.
 */
jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

jest.mock('@expo/vector-icons/MaterialIcons', () => ({
  __esModule: true,
  default: () => null,
}));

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

const EMOJI_PATTERN =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/u;

const COPY =
  'Te enviamos un correo a ada@example.com Abrí el email y hacé click en el link para restablecer tu contraseña.';

function styleOf(element: ReactTestInstance): ViewStyle {
  return (StyleSheet.flatten(element.props.style as StyleProp<ViewStyle>) ??
    {}) as ViewStyle;
}

function textStyleOf(element: ReactTestInstance): TextStyle {
  return (StyleSheet.flatten(element.props.style as StyleProp<TextStyle>) ??
    {}) as TextStyle;
}

function collectStrings(node: unknown, found: string[] = []): string[] {
  if (node === null || node === undefined) {
    return found;
  }

  if (typeof node === 'string') {
    found.push(node);
    return found;
  }

  if (Array.isArray(node)) {
    node.forEach((child) => collectStrings(child, found));
    return found;
  }

  const record = node as {
    children?: unknown;
    props?: { children?: unknown };
  };

  if (record.children) {
    collectStrings(record.children, found);
  }

  if (record.props?.children) {
    collectStrings(record.props.children, found);
  }

  return found;
}

function renderScreen() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ResetPasswordSentScreen />
    </SafeAreaProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('ResetPasswordSentScreen', () => {
  it('writes the title of the state', () => {
    renderScreen();

    expect(screen.getByText('Revisá tu email')).toBeTruthy();
  });

  it('writes the legacy copy with the address of the route param', () => {
    renderScreen();

    expect(screen.getByText(COPY)).toBeTruthy();
    expect(screen.getByText('ada@example.com')).toBeTruthy();
  });

  it('emphasizes the address with the primary text color', () => {
    renderScreen();

    expect(textStyleOf(screen.getByText('ada@example.com')).color).toBe(
      colors.text
    );
  });

  it('offers the way back to the login screen', () => {
    renderScreen();

    const action = screen.getByRole('button', { name: 'Volver al login' });

    expect(action).toBeTruthy();
    expect(textStyleOf(screen.getByText('Volver al login')).color).toBe(
      colors.onPrimary
    );
  });

  it('goes to the login screen', () => {
    renderScreen();

    fireEvent.press(screen.getByRole('button', { name: 'Volver al login' }));

    expect(mockRouterPush).toHaveBeenCalledWith('/(auth)/login');
  });

  it('reserves the platform insets instead of hardcoding a padding', () => {
    renderScreen();

    const centered = styleOf(screen.getByTestId('reset-password-sent-centered'));

    expect(centered.paddingTop).toBe(INSETS.top);
    expect(centered.paddingBottom).toBe(INSETS.bottom);
  });

  it('uses no emoji on the screen', () => {
    renderScreen();

    const strings = collectStrings(screen.toJSON());
    const emoji = strings.filter((value) => EMOJI_PATTERN.test(value));

    expect(emoji).toEqual([]);
  });

  it('reads every color and type value from the design tokens', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'reset-password-sent.tsx'),
      'utf8'
    );

    expect(source).not.toMatch(/constants\/theme/);
    expect(source).not.toMatch(/Colors\./);
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toMatch(/rgba?\(/);
    expect(source).not.toMatch(/shadow(Opacity|Radius|Color|Offset)/);
    expect(source).not.toMatch(/elevation/);
    expect(source).not.toMatch(/gradient/i);
    expect(source).not.toMatch(/textTransform/);
    expect(source).not.toMatch(/paddingTop:\s*60/);
    expect(source).not.toMatch(/marginTop:\s*60/);
    expect(source).not.toMatch(/fontWeight:\s*'bold'/);
    expect(source).not.toMatch(
      /(padding|margin|gap|fontSize|borderRadius|width|height):\s*\d/
    );
    expect(source).not.toMatch(/[📧✉️❌✓]/u);
  });
});
