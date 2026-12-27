import { fireEvent, render, screen } from '@testing-library/react-native';

import { GoogleSignInButton } from '../google-sign-in-button';

const mockMutate = jest.fn();
const mockState: { pending: boolean; error: unknown; configured: boolean } = {
  pending: false,
  error: null,
  configured: true,
};

jest.mock('@/hooks/use-google-login', () => ({
  useGoogleLogin: () => ({
    mutate: (...args: unknown[]) => mockMutate(...args),
    isPending: mockState.pending,
    error: mockState.error,
  }),
}));

jest.mock('@/lib/google-signin', () => ({
  isGoogleSignInConfigured: () => mockState.configured,
}));

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

describe('GoogleSignInButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockState.pending = false;
    mockState.error = null;
    mockState.configured = true;
  });

  it('starts the google sign-in when pressed', () => {
    render(<GoogleSignInButton />);

    fireEvent.press(screen.getByText('Continuar con Google'));

    expect(mockMutate).toHaveBeenCalledTimes(1);
  });

  it('ignores presses while the sign-in is running', () => {
    mockState.pending = true;
    render(<GoogleSignInButton />);

    fireEvent.press(screen.getByRole('button'));

    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('shows the written failure', () => {
    mockState.error = { response: { data: { message: 'Invalid Google token' } } };
    render(<GoogleSignInButton />);

    expect(screen.getByTestId('google-sign-in-error')).toBeTruthy();
  });

  it('explains that google login is unavailable instead of starting it when the client id is missing', () => {
    mockState.configured = false;
    render(<GoogleSignInButton />);

    fireEvent.press(screen.getByText('Continuar con Google'));

    expect(mockMutate).not.toHaveBeenCalled();
    expect(
      screen.getByText('El ingreso con Google no está disponible en esta versión.')
    ).toBeTruthy();
  });
});
