import fs from 'fs';
import path from 'path';

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ResetPasswordScreen from '../reset-password';
import { colors, spacing } from '@/constants/design-system';

/**
 * The auth hooks are mocked so the suite drives the screen through its
 * public interface only: the hooks are the boundary the screen talks to.
 */
const mockRouterPush = jest.fn();
const mockRouterBack = jest.fn();
const mockValidateResetTokenMutate = jest.fn();
const mockResetPasswordMutate = jest.fn();

const mockState: {
  /** What the token validation answers: pending, valid or invalid. */
  tokenResult: 'pending' | 'valid' | 'invalid';
  resetPasswordError: unknown;
  resetPasswordPending: boolean;
} = {
  tokenResult: 'valid',
  resetPasswordError: null,
  resetPasswordPending: false,
};

// The factory resolves the mocks lazily: the hoisted factory runs before the
// module-level bindings are assigned.
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ token: 'token-123' }),
  router: {
    push: (...args: unknown[]) => mockRouterPush(...args),
    replace: (...args: unknown[]) => mockRouterPush(...args),
    back: (...args: unknown[]) => mockRouterBack(...args),
  },
}));

jest.mock('@/hooks/use-auth', () => ({
  useValidateResetToken: () => ({
    mutate: (...args: unknown[]) => mockValidateResetTokenMutate(...args),
    isPending: false,
    error: null,
  }),
  useResetPassword: () => ({
    mutate: (...args: unknown[]) => mockResetPasswordMutate(...args),
    isPending: mockState.resetPasswordPending,
    error: mockState.resetPasswordError,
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

function renderResetPassword() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ResetPasswordScreen />
    </SafeAreaProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();

  mockState.tokenResult = 'valid';
  mockState.resetPasswordError = null;
  mockState.resetPasswordPending = false;

  mockValidateResetTokenMutate.mockImplementation(
    (token: any, options: any) => {
      if (mockState.tokenResult === 'valid') {
        options?.onSuccess?.(true);
        return;
      }

      if (mockState.tokenResult === 'invalid') {
        options?.onSuccess?.(false);
      }
    }
  );

  mockResetPasswordMutate.mockImplementation((data: any, options: any) => {
    if (mockState.resetPasswordError) {
      return;
    }

    options?.onSuccess?.({ ...data });
  });
});

describe('ResetPasswordScreen', () => {
  it('validates the token before showing the form', async () => {
    mockState.tokenResult = 'pending';

    renderResetPassword();

    await waitFor(() => {
      expect(mockValidateResetTokenMutate).toHaveBeenCalledTimes(1);
    });

    expect(mockValidateResetTokenMutate.mock.calls[0][0]).toBe('token-123');
    expect(screen.getByTestId('reset-password-validating')).toBeTruthy();
    expect(screen.getByText('Validando token...')).toBeTruthy();
    expect(screen.queryByLabelText('Contraseña')).toBeNull();
  });

  it('reserves the platform insets on the invalid token state', async () => {
    mockState.tokenResult = 'invalid';

    renderResetPassword();

    await waitFor(() => {
      expect(screen.getByText('Token inválido')).toBeTruthy();
    });

    const centered = styleOf(
      screen.getByTestId('reset-password-invalid-centered')
    );

    expect(centered.paddingTop).toBe(INSETS.top);
    expect(centered.paddingBottom).toBe(INSETS.bottom);
  });

  it('writes the invalid token reason and offers a new link', async () => {
    mockState.tokenResult = 'invalid';

    renderResetPassword();

    await waitFor(() => {
      expect(screen.getByText('Token inválido')).toBeTruthy();
    });

    expect(
      screen.getByText(
        'Este link de recuperación es inválido o ya fue usado. Solicitá uno nuevo.'
      )
    ).toBeTruthy();

    fireEvent.press(
      screen.getByRole('button', { name: 'Solicitar nuevo link' })
    );

    expect(mockRouterPush).toHaveBeenCalledWith('/(auth)/forgot-password');
  });

  it('shows the form once the token is valid', async () => {
    renderResetPassword();

    await waitFor(() => {
      expect(screen.getByRole('header')).toHaveTextContent('Nueva Contraseña');
    });

    expect(screen.getByText('Ingresa tu nueva contraseña')).toBeTruthy();
  });

  it('reserves the top safe area inset instead of hardcoding a top padding', async () => {
    renderResetPassword();

    await waitFor(() => {
      expect(screen.getByTestId('reset-password-header')).toBeTruthy();
    });

    expect(styleOf(screen.getByTestId('reset-password-header')).paddingTop).toBe(
      INSETS.top
    );
    expect(
      styleOf(screen.getByTestId('reset-password-header')).paddingTop
    ).not.toBe(60);
  });

  it('lays the content out with the spacing scale and the bottom inset', async () => {
    renderResetPassword();

    await waitFor(() => {
      expect(screen.getByTestId('reset-password-scroll')).toBeTruthy();
    });

    const content = StyleSheet.flatten(
      screen.getByTestId('reset-password-scroll').props.contentContainerStyle
    ) as ViewStyle;

    expect(content.paddingHorizontal).toBe(spacing.lg);
    expect(content.paddingTop).toBe(spacing.md);
    expect(content.gap).toBe(spacing.xl);
    expect(content.paddingBottom).toBe(INSETS.bottom + spacing.xxl);
  });

  it('shows the password field with its label and keeps it hidden', async () => {
    renderResetPassword();

    await waitFor(() => {
      expect(screen.getByLabelText('Contraseña')).toBeTruthy();
    });

    expect(screen.getByPlaceholderText('••••••••')).toBeTruthy();
    expect(screen.getByLabelText('Contraseña').props.secureTextEntry).toBe(true);
  });

  it('names the reveal control in writing', async () => {
    renderResetPassword();

    await waitFor(() => {
      expect(screen.getByLabelText('Contraseña')).toBeTruthy();
    });

    expect(
      screen.getByRole('button', { name: 'Mostrar contraseña' })
    ).toBeTruthy();
    expect(screen.queryByText('Mostrar')).toBeNull();
  });

  it('reveals the password when the reveal control is pressed', async () => {
    renderResetPassword();

    await waitFor(() => {
      expect(screen.getByLabelText('Contraseña')).toBeTruthy();
    });

    fireEvent.press(screen.getByRole('button', { name: 'Mostrar contraseña' }));

    expect(screen.getByLabelText('Contraseña').props.secureTextEntry).toBe(
      false
    );
    expect(
      screen.getByRole('button', { name: 'Ocultar contraseña' })
    ).toBeTruthy();
  });

  it('blocks the reset and writes the zod message under the field', async () => {
    renderResetPassword();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Restablecer contraseña' })).toBeTruthy();
    });

    fireEvent.press(screen.getByRole('button', { name: 'Restablecer contraseña' }));

    await waitFor(() => {
      expect(
        screen.getByText('La contraseña debe tener al menos 6 caracteres')
      ).toBeTruthy();
    });

    expect(mockResetPasswordMutate).not.toHaveBeenCalled();
  });

  it('resets the password with the token and the new password', async () => {
    renderResetPassword();

    await waitFor(() => {
      expect(screen.getByLabelText('Contraseña')).toBeTruthy();
    });

    fireEvent.changeText(screen.getByLabelText('Contraseña'), 'secret123');
    fireEvent.press(screen.getByRole('button', { name: 'Restablecer contraseña' }));

    await waitFor(() => {
      expect(mockResetPasswordMutate).toHaveBeenCalledTimes(1);
    });

    expect(mockResetPasswordMutate.mock.calls[0][0]).toEqual({
      token: 'token-123',
      password: 'secret123',
    });
  });

  it('goes to the reset-password-success screen', async () => {
    renderResetPassword();

    await waitFor(() => {
      expect(screen.getByLabelText('Contraseña')).toBeTruthy();
    });

    fireEvent.changeText(screen.getByLabelText('Contraseña'), 'secret123');
    fireEvent.press(screen.getByRole('button', { name: 'Restablecer contraseña' }));

    await waitFor(() => {
      expect(mockRouterPush).toHaveBeenCalledTimes(1);
    });

    expect(mockRouterPush).toHaveBeenCalledWith('/(auth)/reset-password-success');
  });

  it('shows the API failure as a written message on the red zone surface', async () => {
    mockState.resetPasswordError = new Error('No se pudo restablecer la contraseña');

    renderResetPassword();

    await waitFor(() => {
      expect(
        screen.getByText('No se pudo restablecer la contraseña')
      ).toBeTruthy();
    });

    const band = screen.getByTestId('reset-password-api-error');

    expect(styleOf(band).backgroundColor).toBe(colors.dangerSurface);
    expect(
      textStyleOf(screen.getByText('No se pudo restablecer la contraseña')).color
    ).toBe(colors.danger);
  });

  it('keeps the action pending while the reset is in flight', async () => {
    mockState.resetPasswordPending = true;

    renderResetPassword();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Restablecer contraseña' })).toBeTruthy();
    });

    const action = screen.getByRole('button', { name: 'Restablecer contraseña' });

    expect(action.props.accessibilityState?.busy).toBe(true);
    expect(action.props.accessibilityState?.disabled).toBe(true);
  });

  it('uses no emoji on the screen', async () => {
    mockState.tokenResult = 'invalid';

    renderResetPassword();

    await waitFor(() => {
      expect(screen.getByText('Token inválido')).toBeTruthy();
    });

    const strings = collectStrings(screen.toJSON());
    const emoji = strings.filter((value) => EMOJI_PATTERN.test(value));

    expect(emoji).toEqual([]);
  });

  it('reads every color and type value from the design tokens', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'reset-password.tsx'),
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
