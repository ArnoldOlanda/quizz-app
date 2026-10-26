import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of, throwError } from 'rxjs';
import { DeepSeekProvider } from 'src/ai/providers/deepseek.provider';
import { AiProviderError } from 'src/ai/providers/ai-provider';

describe('DeepSeekProvider', () => {
  let httpService: { post: jest.Mock };
  let provider: DeepSeekProvider;

  const completion = (content: string) =>
    of({ data: { choices: [{ message: { content } }] } });

  const build = (config: Record<string, unknown> = {}) =>
    new DeepSeekProvider(
      httpService as unknown as HttpService,
      new ConfigService({ DEEPSEEK_API_KEY: 'ds-key', ...config }),
    );

  beforeEach(() => {
    httpService = { post: jest.fn() };
    provider = build();
  });

  it('is not configured without an API key', () => {
    const withoutKey = new DeepSeekProvider(
      httpService as unknown as HttpService,
      new ConfigService({}),
    );

    expect(withoutKey.isConfigured).toBe(false);
    expect(provider.isConfigured).toBe(true);
  });

  it('fails fast when the API key is missing', async () => {
    const withoutKey = new DeepSeekProvider(
      httpService as unknown as HttpService,
      new ConfigService({}),
    );

    await expect(
      withoutKey.complete({ system: 's', user: 'u', maxTokens: 10, temperature: 0.8 }),
    ).rejects.toMatchObject({ kind: 'auth' });
    expect(httpService.post).not.toHaveBeenCalled();
  });

  it('posts to the DeepSeek endpoint with native JSON output mode', async () => {
    httpService.post.mockReturnValue(completion('{"questions":[]}'));

    const content = await provider.complete({
      system: 'system prompt',
      user: 'user prompt',
      maxTokens: 2048,
      temperature: 0.5,
    });

    expect(content).toBe('{"questions":[]}');
    expect(httpService.post).toHaveBeenCalledTimes(1);

    const [url, body, options] = httpService.post.mock.calls[0];
    expect(url).toBe('https://api.deepseek.com/chat/completions');
    expect(body).toEqual({
      model: 'deepseek-flash',
      messages: [
        { role: 'system', content: 'system prompt' },
        { role: 'user', content: 'user prompt' },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.5,
      max_tokens: 2048,
    });
    expect(options.headers.Authorization).toBe('Bearer ds-key');
    expect(options.timeout).toBe(90000);
  });

  it('honours the configured model and base url', async () => {
    httpService.post.mockReturnValue(completion('ok'));
    const custom = build({
      DEEPSEEK_MODEL: 'deepseek-v4-pro',
      DEEPSEEK_BASE_URL: 'https://api.deepseek.com/',
    });

    await custom.complete({
      system: 's',
      user: 'u',
      maxTokens: 10,
      temperature: 0.8,
    });

    const [url, body] = httpService.post.mock.calls[0];
    expect(url).toBe('https://api.deepseek.com/chat/completions');
    expect(body.model).toBe('deepseek-v4-pro');
  });

  it('maps an unauthorized response to an auth error', async () => {
    httpService.post.mockReturnValue(
      throwError(() => ({ response: { status: 401 } })),
    );

    await expect(
      provider.complete({ system: 's', user: 'u', maxTokens: 10, temperature: 0.8 }),
    ).rejects.toMatchObject({ kind: 'auth' });
  });

  it('maps a rate limit response to a rate limit error', async () => {
    httpService.post.mockReturnValue(
      throwError(() => ({ response: { status: 429 } })),
    );

    await expect(
      provider.complete({ system: 's', user: 'u', maxTokens: 10, temperature: 0.8 }),
    ).rejects.toMatchObject({ kind: 'rate_limit' });
  });

  it('maps a timeout to a timeout error', async () => {
    httpService.post.mockReturnValue(
      throwError(() => ({ code: 'ECONNABORTED' })),
    );

    const error = await provider
      .complete({ system: 's', user: 'u', maxTokens: 10, temperature: 0.8 })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(AiProviderError);
    expect((error as AiProviderError).kind).toBe('timeout');
  });

  it('maps an empty completion to an invalid response error', async () => {
    httpService.post.mockReturnValue(of({ data: { choices: [] } }));

    await expect(
      provider.complete({ system: 's', user: 'u', maxTokens: 10, temperature: 0.8 }),
    ).rejects.toMatchObject({ kind: 'invalid_response' });
  });
});
