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

import VerifyEmailScreen from '../verify-email';
import { colors, spacing } from '@/constants/design-system';

/**
 * The auth hooks and the router are mocked so the suite drives the screen
 * through its public interface only: the hook and the navigation are the
 * boundaries the screen talks to.
 */
const mockRouterPush = jest.fn();
const mockResendMutate = jest.fn();

const mockParams: { email?: string } = { email: 'ada@example.com' };

const mockState: {
  resendSuccess: boolean;
  resendError: unknown;
  resendPending: boolean;
} = {
  resendSuccess: false,
  resendError: null,
  resendPending: false,
};

// The factory resolves the mocks lazily: the hoisted factory runs before the
// module-level bindings are assigned.
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  router: {
    push: (...args: unknown[]) => mockRouterPush(...args),
    replace: (...args: unknown[]) => mockRouterPush(...args),
    back: (...args: unknown[]) => mockRouterPush(...args),
  },
}));

jest.mock('@/hooks/use-auth', () => ({
  useResendVerificationEmail: () => ({
    mutate: (...args: unknown[]) => mockResendMutate(...args),
    isPending: mockState.resendPending,
    isSuccess: mockState.resendSuccess,
    error: mockState.resendError,
  }),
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
  'Te enviamos un correo a ada@example.com Abrí el correo y hacé click en el link para activar tu cuenta.';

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
      <VerifyEmailScreen />
    </SafeAreaProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();

  mockParams.email = 'ada@example.com';
  mockState.resendSuccess = false;
  mockState.resendError = null;
  mockState.resendPending = false;
});

describe('VerifyEmailScreen', () => {
  it('writes the title of the state', () => {
    renderScreen();

    expect(screen.getByText('Verificá tu email')).toBeTruthy();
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

  it('writes no note while there is no outcome yet', () => {
    renderScreen();

    expect(screen.queryByText('Email reenviado correctamente')).toBeNull();
    expect(
      screen.queryByText('Error al reenviar el email. Intentá de nuevo.')
    ).toBeNull();
  });

  it('writes the resend success as a message on the green zone surface', () => {
    mockState.resendSuccess = true;

    renderScreen();

    expect(screen.getByText('Email reenviado correctamente')).toBeTruthy();

    const note = screen.getByTestId('verify-email-resend-success');

    expect(styleOf(note).backgroundColor).toBe(colors.successSurface);
    expect(
      textStyleOf(screen.getByText('Email reenviado correctamente')).color
    ).toBe(colors.success);
  });

  it('writes the resend failure as a message on the red zone surface', () => {
    mockState.resendError = new Error('Boom');

    renderScreen();

    const message = 'Error al reenviar el email. Intentá de nuevo.';

    expect(screen.getByText(message)).toBeTruthy();
    expect(screen.getByRole('alert')).toBeTruthy();

    const note = screen.getByTestId('verify-email-resend-error');

    expect(styleOf(note).backgroundColor).toBe(colors.dangerSurface);
    expect(textStyleOf(screen.getByText(message)).color).toBe(colors.danger);
  });

  it('offers the resend action as a named control', () => {
    renderScreen();

    const action = screen.getByRole('button', { name: 'Reenviar email' });

    expect(action).toBeTruthy();
    expect(styleOf(action).width).toBe('100%');
  });

  it('lays the two actions out with the spacing scale', () => {
    renderScreen();

    const actions = screen.getByTestId('verify-email-actions');

    expect(styleOf(actions).gap).toBe(spacing.md);
  });

  it('resends the email with the address of the route param', () => {
    renderScreen();

    fireEvent.press(screen.getByRole('button', { name: 'Reenviar email' }));

    expect(mockResendMutate).toHaveBeenCalledTimes(1);
    expect(mockResendMutate.mock.calls[0][0]).toBe('ada@example.com');
  });

  it('keeps the action pending while the resend is in flight', () => {
    mockState.resendPending = true;

    renderScreen();

    const action = screen.getByRole('button', { name: 'Reenviar email' });

    expect(action.props.accessibilityState?.busy).toBe(true);
    expect(action.props.accessibilityState?.disabled).toBe(true);
  });

  it('does not resend when the route carries no address', () => {
    mockParams.email = undefined;

    renderScreen();

    fireEvent.press(screen.getByRole('button', { name: 'Reenviar email' }));

    expect(mockResendMutate).not.toHaveBeenCalled();
  });

  it('offers the way back to the login screen as a quiet control', () => {
    renderScreen();

    const action = screen.getByRole('button', { name: 'Volver al login' });

    expect(action).toBeTruthy();
    expect(textStyleOf(screen.getByText('Volver al login')).color).toBe(
      colors.textMuted
    );
  });

  it('goes to the login screen', () => {
    renderScreen();

    fireEvent.press(screen.getByRole('button', { name: 'Volver al login' }));

    expect(mockRouterPush).toHaveBeenCalledWith('/(auth)/login');
  });

  it('reserves the platform insets instead of hardcoding a padding', () => {
    renderScreen();

    const centered = styleOf(screen.getByTestId('verify-email-centered'));

    expect(centered.paddingTop).toBe(INSETS.top);
    expect(centered.paddingBottom).toBe(INSETS.bottom);
  });

  it('uses no emoji on the screen', () => {
    mockState.resendSuccess = true;

    renderScreen();

    const strings = collectStrings(screen.toJSON());
    const emoji = strings.filter((value) => EMOJI_PATTERN.test(value));

    expect(emoji).toEqual([]);
  });

  it('reads every color and type value from the design tokens', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'verify-email.tsx'),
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
