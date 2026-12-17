import { render, screen } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';

import { ProfileTabIcon } from '../profile-tab-icon';

const mockAuthState: { user: { avatar: string | null } | null } = { user: null };

jest.mock('@/stores/auth.store', () => ({
  useAuthStore: (selector: (state: typeof mockAuthState) => unknown) =>
    selector(mockAuthState),
}));

describe('ProfileTabIcon', () => {
  beforeEach(() => {
    mockAuthState.user = { avatar: null };
  });

  it('falls back to the person icon when the user has no photo', () => {
    render(<ProfileTabIcon color="#fff" size={24} focused={false} />);

    expect(screen.getByTestId('profile-tab-fallback')).toBeTruthy();
    expect(screen.queryByTestId('profile-tab-avatar')).toBeNull();
  });

  it('falls back to the person icon when nobody is signed in', () => {
    mockAuthState.user = null;

    render(<ProfileTabIcon color="#fff" size={24} focused={false} />);

    expect(screen.getByTestId('profile-tab-fallback')).toBeTruthy();
  });

  it('shows the photo as a circle instead of the icon when there is one', () => {
    mockAuthState.user = { avatar: 'https://cdn.example/ada.png' };

    render(<ProfileTabIcon color="#fff" size={24} focused={false} />);

    const style = StyleSheet.flatten(
      screen.getByTestId('profile-tab-avatar').props.style
    ) as ViewStyle;

    expect(screen.queryByTestId('profile-tab-fallback')).toBeNull();
    expect(style.width).toBe(style.height);
    expect(style.borderRadius).toBe(Number(style.width) / 2);
  });

  it('rings the photo only while the tab is focused', () => {
    mockAuthState.user = { avatar: 'https://cdn.example/ada.png' };

    const ring = (focused: boolean) => {
      const { unmount } = render(
        <ProfileTabIcon color="#fff" size={24} focused={focused} />
      );
      const style = StyleSheet.flatten(
        screen.getByTestId('profile-tab-avatar').props.style
      ) as ViewStyle;
      unmount();
      return style.borderColor;
    };

    expect(ring(true)).not.toBe(ring(false));
  });
});
