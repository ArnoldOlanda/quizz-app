import { toast, useToastStore } from '../toast.store';

describe('useToastStore', () => {
  beforeEach(() => {
    useToastStore.setState({ toasts: [] });
  });

  it('starts without toasts', () => {
    expect(useToastStore.getState().toasts).toEqual([]);
  });

  it('shows a toast with the tone, the message and a default duration', () => {
    toast.error('No se pudo copiar', 'Inténtalo de nuevo.');

    const [shown] = useToastStore.getState().toasts;

    expect(shown).toMatchObject({
      tone: 'danger',
      title: 'No se pudo copiar',
      message: 'Inténtalo de nuevo.',
    });
    expect(shown.duration).toBeGreaterThan(0);
  });

  it('maps the helpers to their tones', () => {
    toast.success('Listo');
    toast.info('Aviso');

    expect(useToastStore.getState().toasts.map((t) => t.tone)).toEqual([
      'success',
      'info',
    ]);
  });

  it('replaces the toast that shares a key instead of stacking another', () => {
    toast.show({ key: 'connection', tone: 'danger', message: 'Sin conexión', duration: null });
    toast.show({ key: 'connection', tone: 'success', message: 'Conexión restablecida' });

    const { toasts } = useToastStore.getState();

    expect(toasts).toHaveLength(1);
    expect(toasts[0]).toMatchObject({ tone: 'success', message: 'Conexión restablecida' });
  });

  it('dismisses a toast by id and by key', () => {
    const id = toast.info('Uno');
    toast.show({ key: 'connection', tone: 'danger', message: 'Dos', duration: null });

    useToastStore.getState().dismiss(id);
    expect(useToastStore.getState().toasts.map((t) => t.message)).toEqual(['Dos']);

    useToastStore.getState().dismissKey('connection');
    expect(useToastStore.getState().toasts).toEqual([]);
  });

  it('keeps only the three newest toasts', () => {
    ['a', 'b', 'c', 'd'].forEach((message) => toast.info(message));

    expect(useToastStore.getState().toasts.map((t) => t.message)).toEqual(['b', 'c', 'd']);
  });
});
