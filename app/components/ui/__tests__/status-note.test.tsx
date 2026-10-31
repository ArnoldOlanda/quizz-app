import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';

import { StatusNote } from '../status-note';
import { colors } from '@/constants/design-system';

function styleOf(element: ReactTestInstance): TextStyle {
  return StyleSheet.flatten(element.props.style as StyleProp<TextStyle>) as TextStyle;
}

describe('StatusNote', () => {
  it('writes the failure on the red zone surface and announces it', () => {
    render(
      <StatusNote
        testID="note"
        message="No se pudo crear el quiz"
      />
    );

    const note = screen.getByTestId('note');

    expect(styleOf(note).backgroundColor).toBe(colors.dangerSurface);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudo crear el quiz'
    );
  });

  it('writes the success on the green zone surface', () => {
    render(
      <StatusNote
        tone="success"
        message="Email reenviado correctamente"
      />
    );

    const message = screen.getByText('Email reenviado correctamente');

    expect(styleOf(message).color).toBe(colors.success);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('does not decorate the note with a glyph', () => {
    render(<StatusNote message="No se pudo crear el quiz" />);

    expect(screen.getByText('No se pudo crear el quiz')).toBeTruthy();
    expect(screen.UNSAFE_queryAllByType(Text)).toHaveLength(1);
  });
});
