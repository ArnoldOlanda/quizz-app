import { AiController } from '../../src/ai/ai.controller';

describe('AiController', () => {
  it('requires an authenticated user', () => {
    const guards = Reflect.getMetadata('__guards__', AiController) as
      | unknown[]
      | undefined;

    expect(guards?.length ?? 0).toBeGreaterThan(0);
  });

  it('limits question generation to 5 requests per minute', () => {
    const handler = AiController.prototype.generateQuestions;

    expect(Reflect.getMetadata('THROTTLER:LIMITdefault', handler)).toBe(5);
    expect(Reflect.getMetadata('THROTTLER:TTLdefault', handler)).toBe(60000);
  });
});
