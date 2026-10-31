import { Ionicons } from '@expo/vector-icons';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet, type StyleProp, type TextStyle } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';

import { AppButton } from '../app-button';
import { EmptyState } from '../empty-state';
import { StatusNote } from '../status-note';
import { fontSizes } from '@/constants/design-system';

function styleOf(element: ReactTestInstance): TextStyle {
  return StyleSheet.flatten(element.props.style as StyleProp<TextStyle>) as TextStyle;
}

describe('EmptyState', () => {
  it('renders the title and the description', () => {
    render(
      <EmptyState
        title="No questions yet"
        description="Write your first question to open a room."
      />
    );

    expect(screen.getByText('No questions yet')).toBeTruthy();
    expect(screen.getByText('Write your first question to open a room.')).toBeTruthy();
  });

  it('renders the next action when one is given', () => {
    render(
      <EmptyState
        title="No questions yet"
        description="Write your first question to open a room."
        action={<AppButton label="Write a question" onPress={jest.fn()} />}
      />
    );

    expect(screen.getByRole('button', { name: 'Write a question' })).toBeTruthy();
  });

  it('omits the action when none is given', () => {
    render(
      <EmptyState
        title="No questions yet"
        description="Write your first question to open a room."
      />
    );

    expect(screen.queryByRole('button')).toBeNull();
  });

  it('does not decorate the empty state with a generic icon bubble', () => {
    render(
      <EmptyState
        title="No questions yet"
        description="Write your first question to open a room."
      />
    );

    expect(screen.UNSAFE_queryAllByType(Ionicons)).toHaveLength(0);
    expect(screen.getAllByRole('text')).toHaveLength(2);
  });

  it('renders a written note between the copy and the action', () => {
    render(
      <EmptyState
        title="Verificá tu email"
        description="Te enviamos un correo a ada@example.com"
        note={<StatusNote tone="success" message="Email reenviado correctamente" />}
      />
    );

    expect(screen.getByText('Email reenviado correctamente')).toBeTruthy();
  });

  it('keeps a useful empty frame with a clear typographic hierarchy', () => {
    render(
      <EmptyState
        testID="empty-state"
        title="No questions yet"
        description="Write your first question to open a room."
      />
    );

    const frame = styleOf(screen.getByTestId('empty-state'));
    const title = styleOf(screen.getByText('No questions yet'));
    const description = styleOf(screen.getByText('Write your first question to open a room.'));

    expect(frame.paddingVertical).toBeGreaterThanOrEqual(24);
    expect(title.fontSize).toBeGreaterThan(description.fontSize ?? 0);
    expect(title.fontSize).toBeLessThanOrEqual(fontSizes.heading);
  });
});
