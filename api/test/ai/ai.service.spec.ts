import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of, throwError } from 'rxjs';
import { AiService } from 'src/ai/ai.service';
import { DeepSeekProvider } from 'src/ai/providers/deepseek.provider';
import { MiniMaxProvider } from 'src/ai/providers/minimax.provider';
import { Difficulty } from 'src/quiz/enums/difficulty.enum';

describe('AiService', () => {
  let httpService: { post: jest.Mock };
  let service: AiService;

  const validPayload = {
    questions: [
      {
        question: '¿Cuál es la capital de Argentina?',
        optionA: 'Buenos Aires',
        optionB: 'Córdoba',
        optionC: 'Rosario',
        optionD: 'Mendoza',
        answer: 'A',
      },
    ],
  };

  const completion = (content: string) =>
    of({ data: { choices: [{ message: { content } }] } });

  const build = async (config: Record<string, unknown>) => {
    httpService = { post: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        DeepSeekProvider,
        MiniMaxProvider,
        { provide: HttpService, useValue: httpService },
        { provide: ConfigService, useValue: new ConfigService(config) },
      ],
    }).compile();

    service = module.get<AiService>(AiService);
  };

  it('uses DeepSeek by default', async () => {
    await build({ DEEPSEEK_API_KEY: 'ds-key' });
    httpService.post.mockReturnValue(completion(JSON.stringify(validPayload)));

    await service.generateQuestions('Argentina', 1, Difficulty.EASY);

    const [url] = httpService.post.mock.calls[0];
    expect(url).toBe('https://api.deepseek.com/chat/completions');
  });

  it('uses MiniMax when AI_PROVIDER selects it', async () => {
    await build({
      AI_PROVIDER: 'minimax',
      MINIMAX_API_KEY: 'mm-key',
      DEEPSEEK_API_KEY: 'ds-key',
    });
    httpService.post.mockReturnValue(completion(JSON.stringify(validPayload)));

    await service.generateQuestions('Argentina', 1);

    const [url] = httpService.post.mock.calls[0];
    expect(url).toBe('https://api.minimax.io/v1/chat/completions');
  });

  it('fails when the selected provider has no API key', async () => {
    await build({ AI_PROVIDER: 'deepseek' });

    await expect(service.generateQuestions('Argentina', 1)).rejects.toThrow(
      /DeepSeek no está configurada/,
    );
    expect(httpService.post).not.toHaveBeenCalled();
  });

  it('rejects an unknown provider', async () => {
    await build({ AI_PROVIDER: 'not-a-provider', DEEPSEEK_API_KEY: 'ds-key' });

    await expect(service.generateQuestions('Argentina', 1)).rejects.toThrow(
      /Proveedor de IA desconocido/,
    );
  });

  it('returns validated questions', async () => {
    await build({ DEEPSEEK_API_KEY: 'ds-key' });
    httpService.post.mockReturnValue(completion(JSON.stringify(validPayload)));

    const questions = await service.generateQuestions(
      'Argentina',
      1,
      Difficulty.EASY,
    );

    expect(questions).toEqual([
      {
        question: '¿Cuál es la capital de Argentina?',
        optionA: 'Buenos Aires',
        optionB: 'Córdoba',
        optionC: 'Rosario',
        optionD: 'Mendoza',
        answer: 'A',
      },
    ]);
  });

  it('strips markdown fences around the JSON payload', async () => {
    await build({ DEEPSEEK_API_KEY: 'ds-key' });
    httpService.post.mockReturnValue(
      completion('```json\n' + JSON.stringify(validPayload) + '\n```'),
    );

    const questions = await service.generateQuestions('Argentina', 1);

    expect(questions).toHaveLength(1);
  });

  it('rejects an answer outside A-D', async () => {
    await build({ DEEPSEEK_API_KEY: 'ds-key' });
    httpService.post.mockReturnValue(
      completion(
        JSON.stringify({
          questions: [{ ...validPayload.questions[0], answer: 'E' }],
        }),
      ),
    );

    await expect(service.generateQuestions('Argentina', 1)).rejects.toThrow(
      /respuesta inválida/,
    );
  });

  it('rejects a payload without questions', async () => {
    await build({ DEEPSEEK_API_KEY: 'ds-key' });
    httpService.post.mockReturnValue(completion(JSON.stringify({ questions: [] })));

    await expect(service.generateQuestions('Argentina', 1)).rejects.toThrow(
      /no contiene preguntas válidas/,
    );
  });

  it('rejects a malformed payload', async () => {
    await build({ DEEPSEEK_API_KEY: 'ds-key' });
    httpService.post.mockReturnValue(completion('not json at all'));

    await expect(service.generateQuestions('Argentina', 1)).rejects.toThrow(
      /formato inválido/,
    );
  });

  it('translates a provider auth failure into a client error', async () => {
    await build({ DEEPSEEK_API_KEY: 'ds-key' });
    httpService.post.mockReturnValue(
      throwError(() => ({ response: { status: 401 } })),
    );

    await expect(service.generateQuestions('Argentina', 1)).rejects.toThrow(
      /API key de DeepSeek inválida/,
    );
  });

  it('translates a provider timeout into a client error', async () => {
    await build({ DEEPSEEK_API_KEY: 'ds-key' });
    httpService.post.mockReturnValue(
      throwError(() => ({ code: 'ECONNABORTED' })),
    );

    await expect(service.generateQuestions('Argentina', 1)).rejects.toThrow(
      /excedió el tiempo de espera/,
    );
  });

  it('sends the configured token budget and temperature', async () => {
    await build({
      DEEPSEEK_API_KEY: 'ds-key',
      AI_MAX_TOKENS: 1234,
      AI_TEMPERATURE: 0.3,
    });
    httpService.post.mockReturnValue(completion(JSON.stringify(validPayload)));

    await service.generateQuestions('Argentina', 1);

    const [, body] = httpService.post.mock.calls[0];
    expect(body.max_tokens).toBe(1234);
    expect(body.temperature).toBe(0.3);
  });
});
