import { fireEvent, render, screen } from '@testing-library/react-native';

import { TextField } from '../text-field';

/**
 * Inside a bottom sheet the field reports its focus to the sheet: the
 * sheet's keyboard animation waits for the focused input before it moves,
 * so without the report the keyboard covers the sheet.
 */

const mockKeyboardStateSet = jest.fn();
let mockInsideSheet = false;

jest.mock('@gorhom/bottom-sheet', () => ({
  useBottomSheetInternal: (unsafe?: boolean) =>
    unsafe === true && mockInsideSheet
      ? { animatedKeyboardState: { set: mockKeyboardStateSet } }
      : null,
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockInsideSheet = false;
});

describe('TextField', () => {
  it('renders the plain input outside a sheet', () => {
    render(
      <TextField label="Nombre del quiz" value="" onChangeText={jest.fn()} />
    );

    expect(screen.getByLabelText('Nombre del quiz')).toBeTruthy();
  });

  it('reports the focus to the sheet inside a sheet', () => {
    mockInsideSheet = true;

    render(
      <TextField label="Nombre del quiz" value="" onChangeText={jest.fn()} />
    );

    fireEvent(screen.getByLabelText('Nombre del quiz'), 'focus', {
      nativeEvent: { target: 42 },
    });

    expect(mockKeyboardStateSet).toHaveBeenCalledTimes(1);

    // The report carries the focused input, which is what the sheet waits
    // for before it gives the keyboard its room.
    const state = { status: 'undetermined', height: 0, target: undefined };
    const updater = mockKeyboardStateSet.mock.calls[0][0];
    expect(updater(state).target).toBe(42);
  });

  it('reports nothing outside a sheet', () => {
    render(
      <TextField label="Nombre del quiz" value="" onChangeText={jest.fn()} />
    );

    fireEvent(screen.getByLabelText('Nombre del quiz'), 'focus', {
      nativeEvent: { target: 42 },
    });

    expect(mockKeyboardStateSet).not.toHaveBeenCalled();
  });
});
