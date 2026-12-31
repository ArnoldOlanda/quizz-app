import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ProfileScreen from '../profile';
import type { User } from '@/types';
import { useAudioSettingsStore } from '@/stores/audio-settings.store';

jest.mock('@/lib/audio-settings-storage', () => ({
  audioSettingsStorage: {
    save: jest.fn().mockResolvedValue(undefined),
    load: jest.fn().mockResolvedValue({ musicEnabled: true, sfxEnabled: true }),
  },
}));

const mockLogout = jest.fn();
const mockAuthState: { user: User | null } = { user: null };

jest.mock('@/stores/auth.store', () => ({
  useAuthStore: (
    selector: (state: { user: User | null; logout: () => void }) => unknown
  ) => selector({ ...mockAuthState, logout: mockLogout }),
}));

const mockPush = jest.fn();
const mockRefetch = jest.fn();
const mockStatsState: {
  data: unknown;
  isLoading: boolean;
  isError: boolean;
} = { data: undefined, isLoading: false, isError: false };

jest.mock('expo-router', () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
}));

jest.mock('@/services/answer.service', () => ({
  useMyStatistics: () => ({ ...mockStatsState, refetch: mockRefetch }),
}));

const mockPickImage = jest.fn();
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: (...args: unknown[]) => mockPickImage(...args),
}));

const mockUploadAvatar = jest.fn();
const mockUploadState = { isPending: false };
jest.mock('@/services/user.service', () => ({
  useUploadAvatar: () => ({
    mutate: (...args: unknown[]) => mockUploadAvatar(...args),
    isPending: mockUploadState.isPending,
  }),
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

const USER: User = {
  id: 'user-1',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  avatar: null,
  isActive: true,
  isSocialLogin: false,
  socialProvider: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

type RenderedNode = {
  props?: { style?: StyleProp<ViewStyle> };
  children?: RenderedNode | RenderedNode[] | null;
} | null;

function walk(node: RenderedNode, visit: (node: NonNullable<RenderedNode>) => void): void {
  if (!node) {
    return;
  }

  if (Array.isArray(node)) {
    node.forEach((child) => walk(child as RenderedNode, visit));
    return;
  }

  visit(node);

  walk(node.children as RenderedNode, visit);
}

function flattenStyle(node: NonNullable<RenderedNode>): ViewStyle {
  return (StyleSheet.flatten(node.props?.style) ?? {}) as ViewStyle;
}

function collectBackgrounds(tree: unknown): string[] {
  const found: string[] = [];

  walk(tree as RenderedNode, (node) => {
    const style = flattenStyle(node);

    if (style.backgroundColor) {
      found.push(String(style.backgroundColor));
    }
  });

  return found;
}

function collectShadowProps(tree: unknown): string[] {
  const found: string[] = [];

  walk(tree as RenderedNode, (node) => {
    const style = flattenStyle(node);

    if (style.shadowColor !== undefined) {
      found.push('shadowColor');
    }

    if (style.shadowOpacity !== undefined) {
      found.push('shadowOpacity');
    }

    if (style.elevation !== undefined) {
      found.push('elevation');
    }
  });

  return found;
}

function collectPaddingTops(tree: unknown): number[] {
  const found: number[] = [];

  walk(tree as RenderedNode, (node) => {
    const style = flattenStyle(node);

    if (typeof style.paddingTop === 'number') {
      found.push(style.paddingTop);
    }
  });

  return found;
}

function renderProfile() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ProfileScreen />
    </SafeAreaProvider>
  );
}

const STATS = {
  totalGames: 12,
  totalAnswers: 60,
  correctAnswers: 45,
  incorrectAnswers: 15,
  accuracy: 75,
  averageScore: 4310,
  averageResponseTime: 1400,
  fastestResponse: 400,
  slowestResponse: 9000,
};

beforeEach(() => {
  mockLogout.mockClear();
  mockRefetch.mockClear();
  mockPush.mockClear();
  mockPickImage.mockReset();
  mockUploadAvatar.mockReset();
  mockUploadState.isPending = false;
  mockAuthState.user = USER;
  mockStatsState.data = STATS;
  mockStatsState.isLoading = false;
  mockStatsState.isError = false;
  useAudioSettingsStore.setState({ musicEnabled: true, sfxEnabled: true });
});

describe('ProfileScreen', () => {
  it('shows the identity of the signed-in user', () => {
    renderProfile();

    expect(screen.getByText('Perfil')).toBeTruthy();
    expect(screen.getByText('Ada Lovelace')).toBeTruthy();
    expect(screen.getByText('ada@example.com')).toBeTruthy();
    expect(screen.getByText('A')).toBeTruthy();
  });

  it('keeps the copy of the upcoming features', () => {
    renderProfile();

    expect(screen.getByText('Próximamente')).toBeTruthy();
    expect(
      screen.getByText('Configuración y más.')
    ).toBeTruthy();
  });

  it('sits on the true-black ground of the design system', () => {
    const tree = renderProfile().toJSON();
    const backgrounds = collectBackgrounds(tree);

    expect(backgrounds).toContain('#000000');
    expect(backgrounds).not.toContain('#444444');
  });

  it('builds its depth without a resting shadow', () => {
    const tree = renderProfile().toJSON();

    expect(collectShadowProps(tree)).toEqual([]);
  });

  it('reserves the top safe-area inset instead of a fixed padding', () => {
    const tree = renderProfile().toJSON();
    const paddingTops = collectPaddingTops(tree);

    expect(paddingTops).toContain(INSETS.top);
    expect(paddingTops).not.toContain(80);
  });

  it('exposes the sign-out as a button and signs the user out', () => {
    renderProfile();

    const signOut = screen.getByRole('button', { name: 'Cerrar sesión' });

    fireEvent.press(signOut);

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it('falls back to a generic identity when there is no user', () => {
    mockAuthState.user = null;

    renderProfile();

    expect(screen.getByText('Usuario')).toBeTruthy();
    expect(screen.getByText('?')).toBeTruthy();
  });

  it('opens the game history', () => {
    renderProfile();

    fireEvent.press(screen.getByRole('button', { name: 'Historial de partidas' }));

    expect(mockPush).toHaveBeenCalledWith('/(app)/game/history');
  });

  describe('sound settings', () => {
    it('shows the title and both labels', () => {
      renderProfile();

      expect(screen.getByTestId('profile-audio')).toBeTruthy();
      expect(screen.getByText('Sonido')).toBeTruthy();
      expect(screen.getByText('Música de fondo')).toBeTruthy();
      expect(screen.getByText('Efectos de sonido')).toBeTruthy();
    });

    it('reflects the stored values, both on by default', () => {
      renderProfile();

      expect(screen.getByTestId('profile-audio-music').props.value).toBe(true);
      expect(screen.getByTestId('profile-audio-sfx').props.value).toBe(true);
    });

    it('reflects the switches being off in the store', () => {
      useAudioSettingsStore.setState({ musicEnabled: false, sfxEnabled: false });

      renderProfile();

      expect(screen.getByTestId('profile-audio-music').props.value).toBe(false);
      expect(screen.getByTestId('profile-audio-sfx').props.value).toBe(false);
    });

    it('exposes both as labelled switches', () => {
      renderProfile();

      expect(screen.getByRole('switch', { name: 'Música de fondo' })).toBeTruthy();
      expect(screen.getByRole('switch', { name: 'Efectos de sonido' })).toBeTruthy();
    });

    it('toggling the music updates only musicEnabled', () => {
      renderProfile();

      fireEvent(screen.getByTestId('profile-audio-music'), 'valueChange', false);

      expect(useAudioSettingsStore.getState().musicEnabled).toBe(false);
      expect(useAudioSettingsStore.getState().sfxEnabled).toBe(true);
    });

    it('toggling the effects updates only sfxEnabled', () => {
      renderProfile();

      fireEvent(screen.getByTestId('profile-audio-sfx'), 'valueChange', false);

      expect(useAudioSettingsStore.getState().sfxEnabled).toBe(false);
      expect(useAudioSettingsStore.getState().musicEnabled).toBe(true);
    });
  });

  describe('statistics', () => {
    it('shows the figures of the player', () => {
      renderProfile();

      expect(screen.getByText('Tus estadísticas')).toBeTruthy();
      expect(screen.getByText('12')).toBeTruthy();
      expect(screen.getByText('Partidas')).toBeTruthy();
      expect(screen.getByText('75 %')).toBeTruthy();
      expect(screen.getByText('Precisión')).toBeTruthy();
      expect(screen.getByText('4310')).toBeTruthy();
      expect(screen.getByText('Puntaje promedio')).toBeTruthy();
      expect(screen.getByText('1,4 s')).toBeTruthy();
      expect(screen.getByText('Tiempo promedio')).toBeTruthy();
    });

    it('rounds the accuracy to a whole percentage', () => {
      mockStatsState.data = { ...STATS, accuracy: 66.6666 };

      renderProfile();

      expect(screen.getByText('67 %')).toBeTruthy();
    });

    it('says so while the figures load', () => {
      mockStatsState.data = undefined;
      mockStatsState.isLoading = true;

      renderProfile();

      expect(screen.getByText('Cargando estadísticas...')).toBeTruthy();
    });

    it('invites the player to play when there are no games yet', () => {
      mockStatsState.data = { ...STATS, totalGames: 0, totalAnswers: 0 };

      renderProfile();

      expect(screen.getByText('Todavía no jugaste ninguna partida.')).toBeTruthy();
      expect(screen.queryByText('Precisión')).toBeNull();
    });

    it('offers a retry when the figures fail to load', () => {
      mockStatsState.data = undefined;
      mockStatsState.isError = true;

      renderProfile();

      expect(screen.getByText('No pudimos cargar tus estadísticas.')).toBeTruthy();

      fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));

      expect(mockRefetch).toHaveBeenCalledTimes(1);
    });
  });

  describe('avatar', () => {
    const PICKED = {
      canceled: false,
      assets: [
        { uri: 'file:///pick/me.jpg', mimeType: 'image/jpeg', fileName: 'me.jpg' },
      ],
    };

    it('centers a circular avatar', () => {
      renderProfile();

      const style = StyleSheet.flatten(
        screen.getByTestId('profile-avatar').props.style
      ) as ViewStyle;

      expect(style.width).toBe(style.height);
      expect(style.borderRadius).toBe(Number(style.width) / 2);
      expect(style.alignSelf).toBe('center');
    });

    it('offers the edit as a pencil button over the avatar corner', () => {
      renderProfile();

      const edit = screen.getByRole('button', { name: 'Cambiar foto' });
      const style = StyleSheet.flatten(edit.props.style) as ViewStyle;

      expect(screen.getByTestId('profile-avatar-edit-icon')).toBeTruthy();
      expect(style.position).toBe('absolute');
      expect(style.top).toBeDefined();
      expect(style.right).toBeDefined();
    });

    it('shows the initial when the user has no photo', () => {
      renderProfile();

      expect(screen.queryByTestId('profile-avatar-image')).toBeNull();
      expect(screen.getByText('A')).toBeTruthy();
    });

    it('shows the photo instead of the initial when the user has one', () => {
      mockAuthState.user = { ...USER, avatar: 'https://cdn.example/ada.png' };

      renderProfile();

      expect(screen.getByTestId('profile-avatar-image')).toBeTruthy();
      expect(screen.queryByText('A')).toBeNull();
    });

    it('opens the gallery only, square-cropped, and uploads the chosen image', async () => {
      mockPickImage.mockResolvedValueOnce(PICKED);

      renderProfile();
      fireEvent.press(screen.getByRole('button', { name: 'Cambiar foto' }));

      await waitFor(() => expect(mockUploadAvatar).toHaveBeenCalledTimes(1));
      expect(mockPickImage).toHaveBeenCalledWith(
        expect.objectContaining({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
        })
      );
      expect(mockUploadAvatar.mock.calls[0][0]).toEqual({
        uri: 'file:///pick/me.jpg',
        mimeType: 'image/jpeg',
        fileName: 'me.jpg',
      });
    });

    it('uploads nothing when the gallery is dismissed', async () => {
      mockPickImage.mockResolvedValueOnce({ canceled: true, assets: null });

      renderProfile();
      fireEvent.press(screen.getByRole('button', { name: 'Cambiar foto' }));

      await waitFor(() => expect(mockPickImage).toHaveBeenCalledTimes(1));
      expect(mockUploadAvatar).not.toHaveBeenCalled();
    });

    it('says so when the upload fails', async () => {
      mockPickImage.mockResolvedValueOnce(PICKED);
      mockUploadAvatar.mockImplementation(
        (_asset: unknown, options: { onError: () => void }) => options.onError()
      );

      renderProfile();
      fireEvent.press(screen.getByRole('button', { name: 'Cambiar foto' }));

      expect(await screen.findByText('No pudimos subir la foto.')).toBeTruthy();
    });

    it('locks the action while a photo is uploading', () => {
      mockUploadState.isPending = true;

      renderProfile();

      expect(screen.getByText('Subiendo foto...')).toBeTruthy();
      fireEvent.press(screen.getByRole('button', { name: 'Subiendo foto...' }));
      expect(mockPickImage).not.toHaveBeenCalled();
    });
  });
});
