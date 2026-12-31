jest.mock('@/lib', () => ({
  getSocket: jest.fn(),
}));

import { act, renderHook } from '@testing-library/react-native';

import { getSocket } from '@/lib';
import { useToastStore } from '@/stores/toast.store';
import { useConnectionToast } from '../use-connection-toast';

const handlers: Record<string, (...args: unknown[]) => void> = {};
const fakeSocket = {
  active: true,
  on: jest.fn((event: string, handler: (...args: unknown[]) => void) => {
    handlers[event] = handler;
  }),
  off: jest.fn(),
};

const toasts = () => useToastStore.getState().toasts;

describe('useConnectionToast', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fakeSocket.active = true;
    useToastStore.setState({ toasts: [] });
    (getSocket as jest.Mock).mockReturnValue(fakeSocket);
  });

  it('shows a lasting offline toast when the connection drops', () => {
    renderHook(() => useConnectionToast());

    act(() => handlers.disconnect('transport close'));

    expect(toasts()).toHaveLength(1);
    expect(toasts()[0]).toMatchObject({ tone: 'danger', title: 'Sin conexión', duration: null });
  });

  it('replaces it with a restored toast when the connection comes back', () => {
    renderHook(() => useConnectionToast());

    act(() => handlers.disconnect('ping timeout'));
    act(() => handlers.connect());

    expect(toasts()).toHaveLength(1);
    expect(toasts()[0]).toMatchObject({ tone: 'success', title: 'Conexión restablecida' });
    expect(toasts()[0].duration).toBeGreaterThan(0);
  });

  it('says nothing when the socket connects without a previous drop', () => {
    renderHook(() => useConnectionToast());

    act(() => handlers.connect());

    expect(toasts()).toEqual([]);
  });

  it('says nothing when the app closed the socket on purpose', () => {
    renderHook(() => useConnectionToast());

    act(() => handlers.disconnect('io client disconnect'));

    expect(toasts()).toEqual([]);
  });

  it('shows the offline toast when the server cannot be reached and it will retry', () => {
    renderHook(() => useConnectionToast());

    act(() => handlers.connect_error(new Error('websocket error')));

    expect(toasts()[0]).toMatchObject({ tone: 'danger', title: 'Sin conexión' });
  });

  it('does not claim a lost connection when the server refused the session', () => {
    fakeSocket.active = false;
    renderHook(() => useConnectionToast());

    act(() => handlers.connect_error(new Error('Unauthorized')));

    expect(toasts()).toEqual([]);
  });

  it('does not stack another toast on repeated failures', () => {
    renderHook(() => useConnectionToast());

    act(() => handlers.disconnect('transport close'));
    act(() => handlers.connect_error(new Error('websocket error')));
    act(() => handlers.connect_error(new Error('websocket error')));

    expect(toasts()).toHaveLength(1);
  });

  it('removes its toast when it unmounts', () => {
    const { unmount } = renderHook(() => useConnectionToast());
    act(() => handlers.disconnect('transport close'));

    unmount();

    expect(toasts()).toEqual([]);
  });
});
