import { PendingAnswers } from 'src/game/pending-answers';

function deferred() {
  let resolve!: () => void;
  let reject!: (e: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('PendingAnswers', () => {
  it('settles immediately when the game has nothing pending', async () => {
    await expect(new PendingAnswers().settle('g1')).resolves.toBeUndefined();
  });

  it('waits for every pending save of the game before settling', async () => {
    const pending = new PendingAnswers();
    const a = deferred();
    const b = deferred();
    pending.track('g1', a.promise);
    pending.track('g1', b.promise);

    let settled = false;
    const done = pending.settle('g1').then(() => {
      settled = true;
    });

    a.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(settled).toBe(false);

    b.resolve();
    await done;
    expect(settled).toBe(true);
  });

  it('does not wait for the saves of another game', async () => {
    const pending = new PendingAnswers();
    const other = deferred();
    pending.track('g2', other.promise);

    await expect(pending.settle('g1')).resolves.toBeUndefined();
  });

  it('settles even when a save fails', async () => {
    const pending = new PendingAnswers();
    const failing = deferred();
    const ok = deferred();
    pending.track('g1', failing.promise);
    pending.track('g1', ok.promise);

    failing.reject(new Error('db down'));
    ok.resolve();

    await expect(pending.settle('g1')).resolves.toBeUndefined();
  });

  it('forgets a settled game', async () => {
    const pending = new PendingAnswers();
    const late = deferred();
    pending.track('g1', late.promise);
    late.resolve();
    await pending.settle('g1');

    expect(pending.count('g1')).toBe(0);
  });

  it('drops a save from the list once it finishes', async () => {
    const pending = new PendingAnswers();
    const a = deferred();
    pending.track('g1', a.promise);
    expect(pending.count('g1')).toBe(1);

    a.resolve();
    await a.promise;
    await Promise.resolve();

    expect(pending.count('g1')).toBe(0);
  });
});
