import { fireEvent, render, screen } from '@testing-library/react-native';

import { SheetHeader } from '../sheet';

describe('SheetHeader', () => {
  it('renders the title and the subtitle', () => {
    render(
      <SheetHeader
        title="Agregar pregunta"
        subtitle="Escribe la pregunta y sus cuatro opciones"
        onClose={jest.fn()}
      />
    );

    expect(screen.getByText('Agregar pregunta')).toBeTruthy();
    expect(
      screen.getByText('Escribe la pregunta y sus cuatro opciones')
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
