import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ProfileScreen from '../profile';
import type { User } from '@/types';

const mockLogout = jest.fn();
const mockAuthState: { user: User | null } = { user: null };

jest.mock('@/stores/auth.store', () => ({
  useAuthStore: (
    selector: (state: { user: User | null; logout: () => void }) => unknown
  ) => selector({ ...mockAuthState, logout: mockLogout }),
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
  props?: { style?: unknown };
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

beforeEach(() => {
  mockLogout.mockClear();
  mockAuthState.user = USER;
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
      screen.getByText('Historial de partidas, estadísticas, configuración y más.')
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
});
