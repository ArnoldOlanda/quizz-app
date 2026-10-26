import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of, throwError } from 'rxjs';
import { MiniMaxProvider } from 'src/ai/providers/minimax.provider';

describe('MiniMaxProvider', () => {
  let httpService: { post: jest.Mock };
  let provider: MiniMaxProvider;

  const completion = (content: string) =>
    of({ data: { choices: [{ message: { content } }] } });

  const build = (config: Record<string, unknown> = {}) =>
    new MiniMaxProvider(
      httpService as unknown as HttpService,
      new ConfigService({ MINIMAX_API_KEY: 'mm-key', ...config }),
    );

  beforeEach(() => {
    httpService = { post: jest.fn() };
    provider = build();
  });

  it('is not configured without an API key', () => {
    const withoutKey = new MiniMaxProvider(
      httpService as unknown as HttpService,
      new ConfigService({}),
    );

    expect(withoutKey.isConfigured).toBe(false);
    expect(provider.isConfigured).toBe(true);
  });

  it('posts to the OpenAI-compatible endpoint without response_format', async () => {
    httpService.post.mockReturnValue(completion('{"questions":[]}'));

    const content = await provider.complete({
      system: 'system prompt',
      user: 'user prompt',
      maxTokens: 2048,
      temperature: 0.8,
    });

    expect(content).toBe('{"questions":[]}');

    const [url, body, options] = httpService.post.mock.calls[0];
    expect(url).toBe('https://api.minimax.io/v1/chat/completions');
    expect(body.response_format).toBeUndefined();
    expect(body.messages).toEqual([
      { role: 'system', content: 'system prompt' },
      { role: 'user', content: 'user prompt' },
    ]);
    expect(options.headers.Authorization).toBe('Bearer mm-key');
  });

  it('never sends the thinking parameter', async () => {
    httpService.post.mockReturnValue(completion('ok'));

    await provider.complete({
      system: 's',
      user: 'u',
      maxTokens: 10,
      temperature: 0.8,
    });

    const [, body] = httpService.post.mock.calls[0];
    expect(body.thinking).toBeUndefined();
  });

  it('reserves extra completion budget for reasoning tokens', async () => {
    httpService.post.mockReturnValue(completion('ok'));

    await provider.complete({
      system: 's',
      user: 'u',
      maxTokens: 4096,
      temperature: 0.8,
    });

    const [, body] = httpService.post.mock.calls[0];
    expect(body.max_completion_tokens).toBe(8192);
  });

  it('forwards reasoning_effort for the M3 family', async () => {
    httpService.post.mockReturnValue(completion('ok'));
    const custom = build({ MINIMAX_REASONING_EFFORT: 'low' });

    await custom.complete({
      system: 's',
      user: 'u',
      maxTokens: 10,
      temperature: 0.8,
    });

    const [, body] = httpService.post.mock.calls[0];
    expect(body.reasoning_effort).toBe('low');
  });

  it('drops reasoning_effort for models that reject it', async () => {
    httpService.post.mockReturnValue(completion('ok'));
    const m2 = build({
      MINIMAX_MODEL: 'MiniMax-M2.5',
      MINIMAX_REASONING_EFFORT: 'low',
    });

    await m2.complete({
      system: 's',
      user: 'u',
      maxTokens: 10,
      temperature: 0.8,
    });

    const [, body] = httpService.post.mock.calls[0];
    expect(body.reasoning_effort).toBeUndefined();
    expect(body.model).toBe('MiniMax-M2.5');
  });

  it('ignores an invalid reasoning effort', async () => {
    httpService.post.mockReturnValue(completion('ok'));
    const invalid = build({ MINIMAX_REASONING_EFFORT: 'turbo' });

    await invalid.complete({
      system: 's',
      user: 'u',
      maxTokens: 10,
      temperature: 0.8,
    });

    const [, body] = httpService.post.mock.calls[0];
    expect(body.reasoning_effort).toBeUndefined();
  });

  it('honours the configured base url', async () => {
    httpService.post.mockReturnValue(completion('ok'));
    const china = build({ MINIMAX_BASE_URL: 'https://api.minimax.cn/v1' });

    await china.complete({
      system: 's',
      user: 'u',
      maxTokens: 10,
      temperature: 0.8,
    });

    const [url] = httpService.post.mock.calls[0];
    expect(url).toBe('https://api.minimax.cn/v1/chat/completions');
  });

  it('maps an unauthorized response to an auth error', async () => {
    httpService.post.mockReturnValue(
      throwError(() => ({ response: { status: 401 } })),
    );

    await expect(
      provider.complete({ system: 's', user: 'u', maxTokens: 10, temperature: 0.8 }),
    ).rejects.toMatchObject({ kind: 'auth' });
  });

  it('maps an empty completion to an invalid response error', async () => {
    httpService.post.mockReturnValue(of({ data: { choices: [] } }));

    await expect(
      provider.complete({ system: 's', user: 'u', maxTokens: 10, temperature: 0.8 }),
    ).rejects.toMatchObject({ kind: 'invalid_response' });
  });
});
