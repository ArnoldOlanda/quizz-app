import fs from 'fs';
import path from 'path';

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ActivateScreen from '../activate';

const mockRouterReplace = jest.fn();
const mockActivateMutate = jest.fn();

const mockState: { token: string | undefined } = { token: 'token-123' };

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ token: mockState.token }),
  router: {
    push: (...args: unknown[]) => mockRouterReplace(...args),
    replace: (...args: unknown[]) => mockRouterReplace(...args),
  },
}));

jest.mock('@/hooks/use-auth', () => ({
  useActivateAccount: () => ({
    mutate: (...args: unknown[]) => mockActivateMutate(...args),
  }),
}));

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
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

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, right: 0, bottom: 34, left: 0 },
};

const EMOJI_PATTERN =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/u;

function ui() {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>
      <ActivateScreen />
    </SafeAreaProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockState.token = 'token-123';
});

describe('ActivateScreen', () => {
  it('shows a loading state while the activation is pending', async () => {
    renderPending();

    await waitFor(() => expect(mockActivateMutate).toHaveBeenCalledTimes(1));
    expect(mockActivateMutate.mock.calls[0][0]).toBe('token-123');
    expect(screen.getByTestId('activate-loading')).toBeTruthy();
    expect(screen.getByText('Activando tu cuenta...')).toBeTruthy();
  });

  it('shows success and goes to login', async () => {
    mockActivateMutate.mockImplementation((_t: string, o: any) =>
      o?.onSuccess?.({})
    );
    render(ui());

    await waitFor(() => expect(screen.getByText('Cuenta activada')).toBeTruthy());

    fireEvent.press(screen.getByRole('button', { name: 'Ir a iniciar sesión' }));
    expect(mockRouterReplace).toHaveBeenCalledWith('/(auth)/login');
  });

  it('writes the reason when the token is invalid and offers a way back', async () => {
    mockActivateMutate.mockImplementation((_t: string, o: any) =>
      o?.onError?.(new Error('boom'))
    );
    render(ui());

    await waitFor(() => expect(screen.getByText('No pudimos activar tu cuenta')).toBeTruthy());
    expect(
      screen.getByText(
        'El link de activación es inválido, venció o ya fue usado. Probá iniciar sesión por si tu cuenta ya está activa.'
      )
    ).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Volver a iniciar sesión' }));
    expect(mockRouterReplace).toHaveBeenCalledWith('/(auth)/login');
  });

  it('shows the missing-token state without calling the API', () => {
    mockState.token = undefined;
    render(ui());

    expect(mockActivateMutate).not.toHaveBeenCalled();
    expect(screen.getByText('Falta el token de activación')).toBeTruthy();
    expect(
      screen.getByText(
        'Este link está incompleto. Abrí de nuevo el link del mail o pedí uno nuevo.'
      )
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Volver a iniciar sesión' })
    ).toBeTruthy();
  });

  it('activates only once per token across re-renders', async () => {
    const view = render(ui());
    view.rerender(ui());
    view.rerender(ui());

    await waitFor(() => expect(mockActivateMutate).toHaveBeenCalledTimes(1));
  });

  it('uses no emoji', () => {
    mockState.token = undefined;
    render(ui());
    const text = JSON.stringify(screen.toJSON());
    expect(EMOJI_PATTERN.test(text)).toBe(false);
  });

  it('reads colors from the design tokens', () => {
    const source = fs.readFileSync(path.join(__dirname, '..', 'activate.tsx'), 'utf8');
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toMatch(/rgba?\(/);
  });
});

function renderPending() {
  mockActivateMutate.mockImplementation(() => undefined);
  return render(ui());
}
