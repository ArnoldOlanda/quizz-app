import { fireEvent, render, screen } from '@testing-library/react-native';
import { KeyboardAvoidingView, Platform, Text } from 'react-native';

import { SheetHeader, SheetKeyboardAvoider } from '../sheet';

describe('SheetHeader', () => {
  it('renders the title and the subtitle', () => {
    render(
      <SheetHeader
        title="Agregar pregunta"
        subtitle="Escribí la pregunta y sus cuatro opciones"
        onClose={jest.fn()}
      />
    );

    expect(screen.getByText('Agregar pregunta')).toBeTruthy();
    expect(
      screen.getByText('Escribí la pregunta y sus cuatro opciones')
    ).toBeTruthy();
  });

  it('closes the sheet from the named close control', () => {
    const onClose = jest.fn();
    render(<SheetHeader title="Agregar pregunta" onClose={onClose} />);

    fireEvent.press(screen.getByRole('button', { name: 'Cerrar' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps the close control at the minimum touch target', () => {
    render(<SheetHeader title="Agregar pregunta" onClose={jest.fn()} />);

    const close = screen.getByRole('button', { name: 'Cerrar' });
    const style = Array.isArray(close.props.style)
      ? Object.assign({}, ...close.props.style.filter(Boolean))
      : close.props.style;

    expect(style.width).toBeGreaterThanOrEqual(44);
    expect(style.height).toBeGreaterThanOrEqual(44);
  });

  it('omits the subtitle when there is none', () => {
    render(<SheetHeader title="Agregar pregunta" onClose={jest.fn()} />);

    expect(screen.queryByTestId('sheet-subtitle')).toBeNull();
  });
});

describe('SheetKeyboardAvoider', () => {
  afterEach(() => {
    // The platform replacement is restored by hand: the preset does not
    // restore the mocks between the tests.
    jest.restoreAllMocks();
  });

  it('gives the keyboard its room on Android, where the window is not resized', () => {
    jest.replaceProperty(Platform, 'OS', 'android');

    render(
      <SheetKeyboardAvoider behavior="height">
        <Text>campo</Text>
      </SheetKeyboardAvoider>
    );

    expect(
      screen.UNSAFE_getByType(KeyboardAvoidingView).props.behavior
    ).toBe('height');
  });

  it('grows the content of a sheet that hugs it', () => {
    jest.replaceProperty(Platform, 'OS', 'android');

    render(
      <SheetKeyboardAvoider behavior="padding">
        <Text>campo</Text>
      </SheetKeyboardAvoider>
    );

    expect(
      screen.UNSAFE_getByType(KeyboardAvoidingView).props.behavior
    ).toBe('padding');
  });

  it('leaves the keyboard to the sheet itself on iOS', () => {
    render(
      <SheetKeyboardAvoider behavior="height">
        <Text>campo</Text>
      </SheetKeyboardAvoider>
    );

    expect(
      screen.UNSAFE_getByType(KeyboardAvoidingView).props.behavior
    ).toBeUndefined();
  });

  it('renders its children', () => {
    render(
      <SheetKeyboardAvoider behavior="height">
        <Text>campo</Text>
      </SheetKeyboardAvoider>
    );

    expect(screen.getByText('campo')).toBeTruthy();
  });
});
