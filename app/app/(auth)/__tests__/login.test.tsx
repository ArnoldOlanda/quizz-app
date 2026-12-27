import fs from 'fs';
import path from 'path';

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import LoginScreen from '../login';
import { colors, spacing } from '@/constants/design-system';

/**
 * The auth hooks are mocked so the suite drives the screen through its
 * public interface only: the hooks are the boundary the screen talks to.
 */
const mockLinkHrefs: string[] = [];
const mockRouterPush = jest.fn();
const mockLoginMutate = jest.fn();

const mockState: {
  loginError: unknown;
  loginPending: boolean;
} = {
  loginError: null,
  loginPending: false,
};

// The factory resolves the mocks lazily: the hoisted factory runs before the
// module-level bindings are assigned.
jest.mock('expo-router', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { Text } = jest.requireActual<typeof import('react-native')>(
    'react-native'
  );

  return {
    Link: ({ href, children }: any) => {
      const hrefValue = typeof href === 'string' ? href : href?.pathname;

      mockLinkHrefs.push(hrefValue);

      const child = React.isValidElement(children)
        ? React.cloneElement(children as React.ReactElement<any>, {
            accessibilityRole: 'link',
            testID: `link:${hrefValue}`,
          })
        : React.createElement(
            Text,
            { accessibilityRole: 'link', testID: `link:${hrefValue}` },
            children
          );

      return React.createElement(React.Fragment, null, child);
    },
    router: {
      push: (...args: unknown[]) => mockRouterPush(...args),
      replace: (...args: unknown[]) => mockRouterPush(...args),
      back: (...args: unknown[]) => mockRouterPush(...args),
    },
  };
});

jest.mock('@/hooks/use-auth', () => ({
  useLogin: () => ({
    mutate: (...args: unknown[]) => mockLoginMutate(...args),
    isPending: mockState.loginPending,
    error: mockState.loginError,
  }),
}));

jest.mock('@/hooks/use-google-login', () => ({
  useGoogleLogin: () => ({ mutate: jest.fn(), isPending: false, error: null }),
}));

jest.mock('@/lib/google-signin', () => ({
  isGoogleSignInConfigured: () => true,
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

function renderLogin() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LoginScreen />
    </SafeAreaProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();

  mockLinkHrefs.length = 0;
  mockState.loginError = null;
  mockState.loginPending = false;
});

describe('LoginScreen', () => {
  it('shows the title and the subtitle in the screen header', () => {
    renderLogin();

    expect(screen.getByRole('header')).toHaveTextContent('Iniciar Sesión');
    expect(screen.getByText('Ingresa a tu cuenta')).toBeTruthy();
  });

  it('reserves the top safe area inset instead of hardcoding a top padding', () => {
    renderLogin();

    expect(styleOf(screen.getByTestId('login-header')).paddingTop).toBe(
      INSETS.top
    );
    expect(styleOf(screen.getByTestId('login-header')).paddingTop).not.toBe(60);
  });

  it('lays the content out with the spacing scale and the bottom inset', () => {
    renderLogin();

    const content = StyleSheet.flatten(
      screen.getByTestId('login-scroll').props.contentContainerStyle
    ) as ViewStyle;

    expect(content.paddingHorizontal).toBe(spacing.lg);
    expect(content.paddingTop).toBe(spacing.md);
    expect(content.gap).toBe(spacing.xl);
    expect(content.paddingBottom).toBe(INSETS.bottom + spacing.xxl);
  });

  it('shows the email field with its label and its placeholder', () => {
    renderLogin();

    expect(screen.getByLabelText('Email')).toBeTruthy();
    expect(screen.getByPlaceholderText('tu@email.com')).toBeTruthy();
  });

  it('shows the password field with its label and keeps it hidden', () => {
    renderLogin();

    expect(screen.getByLabelText('Contraseña')).toBeTruthy();
    expect(screen.getByPlaceholderText('••••••••')).toBeTruthy();
    expect(screen.getByLabelText('Contraseña').props.secureTextEntry).toBe(true);
  });

  it('names the reveal control in writing', () => {
    renderLogin();

    expect(
      screen.getByRole('button', { name: 'Mostrar contraseña' })
    ).toBeTruthy();
    expect(screen.queryByText('Mostrar')).toBeNull();
  });

  it('reveals the password when the reveal control is pressed', () => {
    renderLogin();

    fireEvent.press(screen.getByRole('button', { name: 'Mostrar contraseña' }));

    expect(screen.getByLabelText('Contraseña').props.secureTextEntry).toBe(
      false
    );
    expect(
      screen.getByRole('button', { name: 'Ocultar contraseña' })
    ).toBeTruthy();
  });

  it('blocks the login and writes the zod message under the field', async () => {
    renderLogin();

    fireEvent.press(screen.getByRole('button', { name: 'Iniciar Sesión' }));

    await waitFor(() => {
      expect(screen.getByText('Email inválido')).toBeTruthy();
    });

    expect(mockLoginMutate).not.toHaveBeenCalled();
  });

  it('logs in with the email and the password', async () => {
    renderLogin();

    fireEvent.changeText(screen.getByLabelText('Email'), 'ada@example.com');
    fireEvent.changeText(screen.getByLabelText('Contraseña'), 'secret123');
    fireEvent.press(screen.getByRole('button', { name: 'Iniciar Sesión' }));

    await waitFor(() => {
      expect(mockLoginMutate).toHaveBeenCalledTimes(1);
    });

    expect(mockLoginMutate.mock.calls[0][0]).toEqual({
      email: 'ada@example.com',
      password: 'secret123',
    });
  });

  it('shows the API failure as a written message on the red zone surface', () => {
    mockState.loginError = new Error('No se pudo iniciar sesión');

    renderLogin();

    expect(screen.getByText('No se pudo iniciar sesión')).toBeTruthy();

    const band = screen.getByTestId('login-api-error');

    expect(styleOf(band).backgroundColor).toBe(colors.dangerSurface);
    expect(textStyleOf(screen.getByText('No se pudo iniciar sesión')).color).toBe(
      colors.danger
    );
  });

  it('keeps the action pending while the login is in flight', () => {
    mockState.loginPending = true;

    renderLogin();

    const action = screen.getByRole('button', { name: 'Iniciar Sesión' });

    expect(action.props.accessibilityState?.busy).toBe(true);
    expect(action.props.accessibilityState?.disabled).toBe(true);
  });

  it('offers the forgot password link', () => {
    renderLogin();

    expect(
      screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' })
    ).toBeTruthy();
    expect(mockLinkHrefs).toContain('/(auth)/forgot-password');
  });

  it('offers the register link in the footer', () => {
    renderLogin();

    expect(screen.getByRole('link', { name: 'Registrate' })).toBeTruthy();
    expect(mockLinkHrefs).toContain('/(auth)/register');
    expect(screen.getByText('¿No tienes cuenta?')).toBeTruthy();
  });

  it('uses no emoji on the screen', () => {
    renderLogin();

    const strings = collectStrings(screen.toJSON());
    const emoji = strings.filter((value) => EMOJI_PATTERN.test(value));

    expect(emoji).toEqual([]);
  });

  it('reads every color and type value from the design tokens', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'login.tsx'),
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
    expect(source).not.toMatch(/fontWeight:\s*'bold'/);
    expect(source).not.toMatch(/[📧✉️❌✓]/u);
  });
});
