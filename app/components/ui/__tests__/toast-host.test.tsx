import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { toast, useToastStore } from '@/stores/toast.store';
import { ToastHost } from '../toast-host';

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};

function renderHost() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ToastHost />
    </SafeAreaProvider>
  );
}

describe('ToastHost', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useToastStore.setState({ toasts: [] });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders nothing while there are no toasts', () => {
    renderHost();

    expect(screen.queryByTestId('toast-host')).toBeNull();
  });

  it('shows the title and the message of a toast', () => {
    renderHost();

    act(() => {
      toast.info('Sala cerrada', 'El host cerró la sala');
    });

    expect(screen.getByText('Sala cerrada')).toBeTruthy();
    expect(screen.getByText('El host cerró la sala')).toBeTruthy();
  });

  it('announces a failure as an alert', () => {
    renderHost();

    act(() => {
      toast.error('Error', 'No se pudo');
    });

    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('dismisses a toast when it is tapped', () => {
    renderHost();
    act(() => {
      toast.info('Aviso');
    });

    fireEvent.press(screen.getByText('Aviso'));

    expect(useToastStore.getState().toasts).toEqual([]);
  });

  it('dismisses a toast once its duration passes', () => {
    renderHost();
    act(() => {
      toast.show({ tone: 'info', message: 'Pasajero', duration: 3000 });
    });

    act(() => {
      jest.advanceTimersByTime(2999);
    });
    expect(screen.getByText('Pasajero')).toBeTruthy();

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.queryByText('Pasajero')).toBeNull();
  });

  it('keeps a toast without duration until it is dismissed', () => {
    renderHost();
    act(() => {
      toast.show({ key: 'connection', tone: 'danger', message: 'Sin conexión', duration: null });
    });

    act(() => {
      jest.advanceTimersByTime(60_000);
    });

    expect(screen.getByText('Sin conexión')).toBeTruthy();
  });
});
