import { AnswerModule } from 'src/answer/answer.module';

describe('AnswerModule', () => {
  it('does not register an AnswerGateway provider', () => {
    const providers: Array<{ name?: string }> = Reflect.getMetadata('providers', AnswerModule);
    expect(providers.map((p) => p.name)).not.toContain('AnswerGateway');
  });
});
