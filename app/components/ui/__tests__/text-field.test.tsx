import { render, screen } from '@testing-library/react-native';

import { TextField } from '../text-field';

/**
 * Inside a bottom sheet the field renders the sheet's own text input: the
 * sheet learns which input has focus through it, and that is what makes the
 * sheet give the keyboard its room.
 */

const mockBottomSheetTextInput = jest.fn();
let mockInsideSheet = false;

jest.mock('@gorhom/bottom-sheet', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { TextInput: RNTextInput } = jest.requireActual<
    typeof import('react-native')
  >('react-native');

  return {
    BottomSheetTextInput: React.forwardRef(function BottomSheetTextInput(
      props: any,
      ref: any
    ) {
      mockBottomSheetTextInput(props);
      return React.createElement(RNTextInput, { ...props, ref });
    }),
    useBottomSheetInternal: (unsafe?: boolean) =>
      unsafe === true && mockInsideSheet ? { animatedKeyboardState: {} } : null,
  };
});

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
    expect(mockBottomSheetTextInput).not.toHaveBeenCalled();
  });

  it('renders the sheet input inside a sheet', () => {
    mockInsideSheet = true;

    render(
      <TextField label="Nombre del quiz" value="" onChangeText={jest.fn()} />
    );

    // The sheet's input is the one that reports the focus to the sheet, and
    // that is what makes the sheet move with the keyboard.
    expect(mockBottomSheetTextInput).toHaveBeenCalled();
    expect(screen.getByLabelText('Nombre del quiz')).toBeTruthy();
  });
});
