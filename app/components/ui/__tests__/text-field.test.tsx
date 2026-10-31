import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';

import { TextField } from '../text-field';
import { colors } from '@/constants/design-system';

function styleOf(element: ReactTestInstance): TextStyle {
  return StyleSheet.flatten(element.props.style as StyleProp<TextStyle>) as TextStyle;
}

describe('TextField', () => {
  it('keeps the label visible above the field instead of floating it', () => {
    render(<TextField label="Room code" />);

    const input = screen.getByLabelText('Room code');

    expect(screen.getByText('Room code')).toBeTruthy();
    expect(within(input).queryByText('Room code')).toBeNull();
  });

  it('associates the error with the field and shows it near the field', () => {
    render(<TextField label="Room code" error="Enter the room code" />);

    const input = screen.getByLabelText('Room code');

    expect(screen.getByText('Enter the room code')).toBeTruthy();
    expect(screen.getByRole('alert')).toHaveTextContent('Enter the room code');
    expect(input.props.accessibilityHint).toContain('Enter the room code');
    expect(styleOf(input).borderColor).toBe(colors.danger);
  });

  it('shows the helper text while the field is valid', () => {
    render(<TextField label="Room code" helperText="Eight characters, no spaces" />);

    expect(screen.getByText('Eight characters, no spaces')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('replaces the helper text with the error', () => {
    render(
      <TextField
        label="Room code"
        helperText="Eight characters, no spaces"
        error="Enter the room code"
      />
    );

    expect(screen.queryByText('Eight characters, no spaces')).toBeNull();
    expect(screen.getByText('Enter the room code')).toBeTruthy();
  });

  it('marks the focus state visibly', () => {
    render(<TextField label="Room code" />);

    const input = screen.getByLabelText('Room code');
    expect(styleOf(input).borderColor).toBe(colors.border);

    fireEvent(input, 'focus');
    expect(styleOf(screen.getByLabelText('Room code')).borderColor).toBe(colors.borderStrong);

    fireEvent(input, 'blur');
    expect(styleOf(screen.getByLabelText('Room code')).borderColor).toBe(colors.border);
  });

  it('keeps the field above the 44px touch target', () => {
    render(<TextField label="Room code" />);

    expect(styleOf(screen.getByLabelText('Room code')).minHeight).toBeGreaterThanOrEqual(44);
  });

  it('forwards the text input props it extends', () => {
    const onChangeText = jest.fn();
    render(
      <TextField
        label="Room code"
        value=""
        placeholder="ABC-123"
        keyboardType="default"
        onChangeText={onChangeText}
      />
    );

    const input = screen.getByLabelText('Room code');

    expect(screen.getByPlaceholderText('ABC-123')).toBeTruthy();

    fireEvent.changeText(input, 'ABC-123');

    expect(onChangeText).toHaveBeenCalledWith('ABC-123');
  });

  it('keeps the field unchanged when no trailing node is given', () => {
    render(<TextField label="Room code" />);

    const input = screen.getByLabelText('Room code');

    expect(styleOf(input).paddingRight).toBeUndefined();
    expect(styleOf(input).borderColor).toBe(colors.border);
  });

  it('renders a trailing node inside the field and makes room for it', () => {
    render(
      <TextField
        label="Room code"
        trailing={<Text>Show</Text>}
      />
    );

    expect(screen.getByText('Show')).toBeTruthy();
    expect(styleOf(screen.getByLabelText('Room code')).paddingRight).toBe(88);
  });
});
