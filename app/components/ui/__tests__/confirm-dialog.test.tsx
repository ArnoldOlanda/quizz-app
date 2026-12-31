import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { confirm, useConfirmStore } from '@/stores/confirm.store';
import { ConfirmDialog } from '../confirm-dialog';

describe('ConfirmDialog', () => {
  beforeEach(() => {
    useConfirmStore.setState({ request: null });
  });

  it('renders nothing while no confirmation is open', () => {
    render(<ConfirmDialog />);

    expect(screen.queryByText('Cerrar sala')).toBeNull();
  });

  it('shows the title, the message and both actions', () => {
    render(<ConfirmDialog />);

    act(() => {
      void confirm({
        title: 'Cerrar sala',
        message: 'Todos serán expulsados.',
        confirmLabel: 'Cerrar',
      });
    });

    expect(screen.getByText('Cerrar sala')).toBeTruthy();
    expect(screen.getByText('Todos serán expulsados.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeTruthy();
  });

  it('resolves true and closes when the person accepts', async () => {
    render(<ConfirmDialog />);
    let answer!: Promise<boolean>;
    act(() => {
      answer = confirm({ title: 'Salir', message: '¿Salir?', confirmLabel: 'Salir' });
    });

    fireEvent.press(screen.getByRole('button', { name: 'Salir' }));

    await expect(answer).resolves.toBe(true);
    expect(screen.queryByText('¿Salir?')).toBeNull();
  });

  it('resolves false when the person cancels', async () => {
    render(<ConfirmDialog />);
    let answer!: Promise<boolean>;
    act(() => {
      answer = confirm({ title: 'Salir', message: '¿Salir?' });
    });

    fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

    await expect(answer).resolves.toBe(false);
  });

  it('treats the Android back button as a cancel', async () => {
    render(<ConfirmDialog />);
    let answer!: Promise<boolean>;
    act(() => {
      answer = confirm({ title: 'Salir', message: '¿Salir?' });
    });

    fireEvent(screen.getByTestId('confirm-dialog'), 'requestClose');

    await expect(answer).resolves.toBe(false);
  });
});
