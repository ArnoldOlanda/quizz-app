import { confirm, useConfirmStore } from '../confirm.store';

describe('confirm', () => {
  beforeEach(() => {
    useConfirmStore.setState({ request: null });
  });

  const OPTIONS = {
    title: 'Cerrar sala',
    message: '¿Seguro?',
    confirmLabel: 'Cerrar',
    destructive: true,
  };

  it('opens a request and resolves true when it is accepted', async () => {
    const answer = confirm(OPTIONS);

    expect(useConfirmStore.getState().request).toMatchObject(OPTIONS);

    useConfirmStore.getState().resolve(true);

    await expect(answer).resolves.toBe(true);
    expect(useConfirmStore.getState().request).toBeNull();
  });

  it('resolves false when it is cancelled', async () => {
    const answer = confirm(OPTIONS);

    useConfirmStore.getState().resolve(false);

    await expect(answer).resolves.toBe(false);
  });

  it('defaults the labels and the tone', () => {
    void confirm({ title: 'Salir', message: '¿Salir?' });

    expect(useConfirmStore.getState().request).toMatchObject({
      confirmLabel: 'Aceptar',
      cancelLabel: 'Cancelar',
      destructive: false,
    });
  });

  it('cancels the open request when another one arrives', async () => {
    const first = confirm(OPTIONS);
    const second = confirm({ title: 'Otro', message: 'x' });

    await expect(first).resolves.toBe(false);
    expect(useConfirmStore.getState().request?.title).toBe('Otro');

    useConfirmStore.getState().resolve(true);
    await expect(second).resolves.toBe(true);
  });

  it('ignores a resolve when nothing is open', () => {
    expect(() => useConfirmStore.getState().resolve(true)).not.toThrow();
  });
});
