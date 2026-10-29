import { Ionicons } from '@expo/vector-icons';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import {
  ActivityIndicator,
  StyleSheet,
  type ColorValue,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';

import { AppButton } from '../app-button';
import { colors, radii } from '@/constants/design-system';

type RenderedNode = {
  props?: { style?: StyleProp<TextStyle> };
  children?: (RenderedNode | string)[] | null;
};

function styleOf(element: ReactTestInstance): TextStyle {
  return StyleSheet.flatten(element.props.style as StyleProp<TextStyle>) as TextStyle;
}

/**
 * Every filled surface in the rendered control. A control that wraps an icon
 * in a colored square would show up here as an extra background.
 */
function backgroundColorsInTree(): (ColorValue | undefined)[] {
  const found: (ColorValue | undefined)[] = [];

  const visit = (node: RenderedNode | string | null): void => {
    if (node === null || typeof node === 'string') {
      return;
    }

    if (node.props) {
      const flat = StyleSheet.flatten(node.props.style as StyleProp<TextStyle>) as
        | TextStyle
        | undefined;
      found.push(flat?.backgroundColor);
    }

    (node.children ?? []).forEach((child) => {
      visit(child);
    });
  };

  visit(screen.toJSON() as RenderedNode | null);

  return found;
}

describe('AppButton', () => {
  it('renders its label as an accessible button and reports presses', () => {
    const onPress = jest.fn();
    render(<AppButton label="Start round" onPress={onPress} />);

    const button = screen.getByRole('button', { name: 'Start round' });
    fireEvent.press(button);

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('inverts the primary variant into white-on-black', () => {
    render(<AppButton label="Start round" onPress={jest.fn()} />);

    const button = screen.getByRole('button', { name: 'Start round' });

    expect(button).toHaveStyle({ backgroundColor: colors.primary });
    expect(screen.getByText('Start round')).toHaveStyle({ color: colors.onPrimary });
  });

  it('gives the secondary variant a raised surface instead of a filled block', () => {
    render(<AppButton label="Back" onPress={jest.fn()} variant="secondary" />);

    const button = screen.getByRole('button', { name: 'Back' });

    expect(button).toHaveStyle({ backgroundColor: colors.surfaceRaised });
    expect(screen.getByText('Back')).toHaveStyle({ color: colors.text });
  });

  it('keeps the ghost variant unfilled', () => {
    render(<AppButton label="Cancel" onPress={jest.fn()} variant="ghost" />);

    const button = screen.getByRole('button', { name: 'Cancel' });

    expect(styleOf(button).backgroundColor).toBeUndefined();
    expect(screen.getByText('Cancel')).toHaveStyle({ color: colors.textMuted });
  });

  it('marks the danger variant with the danger role', () => {
    render(<AppButton label="Leave round" onPress={jest.fn()} variant="danger" />);

    const button = screen.getByRole('button', { name: 'Leave round' });

    expect(button).toHaveStyle({ backgroundColor: colors.dangerSurface });
    expect(screen.getByText('Leave round')).toHaveStyle({ color: colors.danger });
  });

  it('keeps every variant on the 8px control radius', () => {
    render(
      <>
        <AppButton label="Primary" onPress={jest.fn()} />
        <AppButton label="Secondary" onPress={jest.fn()} variant="secondary" />
        <AppButton label="Ghost" onPress={jest.fn()} variant="ghost" />
        <AppButton label="Danger" onPress={jest.fn()} variant="danger" />
      </>
    );

    expect(styleOf(screen.getByRole('button', { name: 'Primary' })).borderRadius).toBe(radii.sm);
    expect(styleOf(screen.getByRole('button', { name: 'Secondary' })).borderRadius).toBe(radii.sm);
    expect(styleOf(screen.getByRole('button', { name: 'Ghost' })).borderRadius).toBe(radii.sm);
    expect(styleOf(screen.getByRole('button', { name: 'Danger' })).borderRadius).toBe(radii.sm);
  });

  it('keeps both sizes above the 44px touch target', () => {
    render(
      <>
        <AppButton label="Small" onPress={jest.fn()} size="small" />
        <AppButton label="Medium" onPress={jest.fn()} size="medium" />
      </>
    );

    expect(styleOf(screen.getByRole('button', { name: 'Small' })).minHeight).toBeGreaterThanOrEqual(44);
    expect(styleOf(screen.getByRole('button', { name: 'Medium' })).minHeight).toBeGreaterThanOrEqual(44);
  });

  it('renders a leading and a trailing icon without a colored icon square', async () => {
    render(
      <AppButton
        label="Join room"
        onPress={jest.fn()}
        icon="enter-outline"
        trailingIcon="chevron-forward"
      />
    );

    // The icon set resolves its font asynchronously; flush it inside act.
    await act(async () => {});

    const icons = screen.UNSAFE_getAllByType(Ionicons);

    expect(icons).toHaveLength(2);
    expect(icons[0].props.name).toBe('enter-outline');
    expect(icons[1].props.name).toBe('chevron-forward');

    const filled = backgroundColorsInTree().filter(
      (background): background is string => typeof background === 'string'
    );

    expect(filled).toEqual([colors.primary]);
  });

  it('reports the busy state and blocks presses while loading', () => {
    const onPress = jest.fn();
    render(<AppButton label="Connecting" onPress={onPress} loading />);

    const button = screen.getByRole('button', { name: 'Connecting' });

    expect(button).toBeBusy();
    expect(button).toBeDisabled();
    expect(screen.UNSAFE_getByType(ActivityIndicator)).toBeTruthy();

    fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
  });

  it('reports the disabled state and blocks presses', () => {
    const onPress = jest.fn();
    render(<AppButton label="Start round" onPress={onPress} disabled />);

    const button = screen.getByRole('button', { name: 'Start round' });

    expect(button).toBeDisabled();
    expect(button).not.toBeBusy();

    fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
  });

  it('stretches to the full width when asked', () => {
    render(<AppButton label="Start round" onPress={jest.fn()} fullWidth />);

    expect(styleOf(screen.getByRole('button', { name: 'Start round' })).width).toBe('100%');
  });

  it('uses the provided accessibility label instead of the visible text', () => {
    render(
      <AppButton label="Start" onPress={jest.fn()} accessibilityLabel="Start the live round" />
    );

    expect(screen.getByRole('button', { name: 'Start the live round' })).toBeTruthy();
  });

  it('answers a press with a restrained scale', () => {
    render(<AppButton label="Start round" onPress={jest.fn()} />);

    const button = screen.getByRole('button', { name: 'Start round' });
    expect(styleOf(button).transform).toBeUndefined();

    fireEvent(button, 'pressIn');

    expect(styleOf(screen.getByRole('button', { name: 'Start round' })).transform).toEqual([
      { scale: 0.97 },
    ]);
  });
});
