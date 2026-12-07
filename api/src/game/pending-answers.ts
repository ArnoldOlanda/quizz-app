/**
 * Tracks the answer saves still in flight per game, so the end of the game
 * can wait for them and the final results always include every answer.
 */
export class PendingAnswers {
  private readonly byGame = new Map<string, Set<Promise<unknown>>>();

  track(gameId: string, save: Promise<unknown>): void {
    let saves = this.byGame.get(gameId);
    if (!saves) {
      saves = new Set();
      this.byGame.set(gameId, saves);
    }

    const tracked: Promise<unknown> = save
      .catch(() => undefined)
      .then(() => {
        this.byGame.get(gameId)?.delete(tracked);
      });
    saves.add(tracked);
  }

  count(gameId: string): number {
    return this.byGame.get(gameId)?.size ?? 0;
  }

  /** Resolves once every tracked save of the game finished (failed or not). */
  async settle(gameId: string): Promise<void> {
    const saves = this.byGame.get(gameId);
    if (saves) {
      await Promise.allSettled([...saves]);
    }
    this.byGame.delete(gameId);
  }
}
