import fs from 'fs';
import path from 'path';

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ForgotPasswordScreen from '../forgot-password';
import { colors, spacing } from '@/constants/design-system';

/**
 * The auth hooks are mocked so the suite drives the screen through its
 * public interface only: the hooks are the boundary the screen talks to.
 */
const mockRouterPush = jest.fn();
const mockRouterBack = jest.fn();
const mockForgotPasswordMutate = jest.fn();

const mockState: {
  forgotPasswordError: unknown;
  forgotPasswordPending: boolean;
} = {
  forgotPasswordError: null,
  forgotPasswordPending: false,
};

// The factory resolves the mocks lazily: the hoisted factory runs before the
// module-level bindings are assigned.
jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockRouterPush(...args),
    replace: (...args: unknown[]) => mockRouterPush(...args),
    back: (...args: unknown[]) => mockRouterBack(...args),
  },
}));

jest.mock('@/hooks/use-auth', () => ({
  useForgotPassword: () => ({
    mutate: (...args: unknown[]) => mockForgotPasswordMutate(...args),
    isPending: mockState.forgotPasswordPending,
    error: mockState.forgotPasswordError,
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

function renderForgotPassword() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ForgotPasswordScreen />
    </SafeAreaProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();

  mockState.forgotPasswordError = null;
  mockState.forgotPasswordPending = false;

  mockForgotPasswordMutate.mockImplementation((data: any, options: any) => {
    if (mockState.forgotPasswordError) {
      return;
    }

    options?.onSuccess?.({ ...data });
  });
});

describe('ForgotPasswordScreen', () => {
  it('shows the title and the subtitle in the screen header', () => {
    renderForgotPassword();

    expect(screen.getByRole('header')).toHaveTextContent('Recuperar Contraseña');
    expect(
      screen.getByText(
        'Ingresa tu email y te enviaremos un link para restablecer tu contraseña'
      )
    ).toBeTruthy();
  });

  it('reserves the top safe area inset instead of hardcoding a top padding', () => {
    renderForgotPassword();

    expect(styleOf(screen.getByTestId('forgot-password-header')).paddingTop).toBe(
      INSETS.top
    );
    expect(
      styleOf(screen.getByTestId('forgot-password-header')).paddingTop
    ).not.toBe(60);
  });

  it('lays the content out with the spacing scale and the bottom inset', () => {
    renderForgotPassword();

    const content = StyleSheet.flatten(
      screen.getByTestId('forgot-password-scroll').props.contentContainerStyle
    ) as ViewStyle;

    expect(content.paddingHorizontal).toBe(spacing.lg);
    expect(content.paddingTop).toBe(spacing.md);
    expect(content.gap).toBe(spacing.xl);
    expect(content.paddingBottom).toBe(INSETS.bottom + spacing.xxl);
  });

  it('shows the email field with its label and its placeholder', () => {
    renderForgotPassword();

    expect(screen.getByLabelText('Email')).toBeTruthy();
    expect(screen.getByPlaceholderText('tu@email.com')).toBeTruthy();
  });

  it('blocks the request and writes the zod message under the field', async () => {
    renderForgotPassword();

    fireEvent.press(screen.getByRole('button', { name: 'Enviar link' }));

    await waitFor(() => {
      expect(screen.getByText('Email inválido')).toBeTruthy();
    });

    expect(mockForgotPasswordMutate).not.toHaveBeenCalled();
  });

  it('sends the email to the mutation', async () => {
    renderForgotPassword();

    fireEvent.changeText(screen.getByLabelText('Email'), 'ada@example.com');
    fireEvent.press(screen.getByRole('button', { name: 'Enviar link' }));

    await waitFor(() => {
      expect(mockForgotPasswordMutate).toHaveBeenCalledTimes(1);
    });

    expect(mockForgotPasswordMutate.mock.calls[0][0]).toEqual({
      email: 'ada@example.com',
    });
  });

  it('goes to the reset-password-sent screen with the email param', async () => {
    renderForgotPassword();

    fireEvent.changeText(screen.getByLabelText('Email'), 'ada@example.com');
    fireEvent.press(screen.getByRole('button', { name: 'Enviar link' }));

    await waitFor(() => {
      expect(mockRouterPush).toHaveBeenCalledTimes(1);
    });

    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/(auth)/reset-password-sent',
      params: { email: 'ada@example.com' },
    });
  });

  it('shows the API failure as a written message on the red zone surface', () => {
    mockState.forgotPasswordError = new Error('No se pudo enviar el email');

    renderForgotPassword();

    expect(screen.getByText('No se pudo enviar el email')).toBeTruthy();

    const band = screen.getByTestId('forgot-password-api-error');

    expect(styleOf(band).backgroundColor).toBe(colors.dangerSurface);
    expect(
      textStyleOf(screen.getByText('No se pudo enviar el email')).color
    ).toBe(colors.danger);
  });

  it('keeps the action pending while the request is in flight', () => {
    mockState.forgotPasswordPending = true;

    renderForgotPassword();

    const action = screen.getByRole('button', { name: 'Enviar link' });

    expect(action.props.accessibilityState?.busy).toBe(true);
    expect(action.props.accessibilityState?.disabled).toBe(true);
  });

  it('goes back to the previous screen from the back action', () => {
    renderForgotPassword();

    const back = screen.getByRole('button', { name: 'Volver al login' });

    expect(screen.queryByText('← Volver al login')).toBeNull();

    fireEvent.press(back);

    expect(mockRouterBack).toHaveBeenCalledTimes(1);
  });

  it('uses no emoji on the screen', () => {
    renderForgotPassword();

    const strings = collectStrings(screen.toJSON());
    const emoji = strings.filter((value) => EMOJI_PATTERN.test(value));

    expect(emoji).toEqual([]);
  });

  it('reads every color and type value from the design tokens', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'forgot-password.tsx'),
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
    expect(source).not.toMatch(/[📧✉️❌✓]/u);
  });
});
