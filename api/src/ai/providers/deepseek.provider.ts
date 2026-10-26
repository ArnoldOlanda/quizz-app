import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import {
  AiCompletionRequest,
  AiProvider,
  AiProviderError,
  AiProviderId,
  DEFAULT_AI_TIMEOUT_MS,
} from './ai-provider';

interface DeepSeekResponse {
  choices?: {
    message?: {
      content?: string;
    };
  }[];
}

/**
 * DeepSeek direct API (https://api.deepseek.com), OpenAI-compatible.
 *
 * Supports native JSON output mode (`response_format: json_object`), so the
 * prompt and the parser in `AiService` can rely on a JSON payload.
 */
@Injectable()
export class DeepSeekProvider implements AiProvider {
  readonly id: AiProviderId = 'deepseek';
  readonly displayName = 'DeepSeek';

  private readonly logger = new Logger(DeepSeekProvider.name);
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly model: string;
  private readonly timeoutMs: number;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.apiKey = this.configService.get<string>('DEEPSEEK_API_KEY') ?? '';
    this.baseUrl = (
      this.configService.get<string>('DEEPSEEK_BASE_URL') ??
      'https://api.deepseek.com'
    ).replace(/\/+$/, '');
    this.model =
      this.configService.get<string>('DEEPSEEK_MODEL') ?? 'deepseek-flash';
    this.timeoutMs =
      this.configService.get<number>('AI_TIMEOUT_MS') ?? DEFAULT_AI_TIMEOUT_MS;
  }

  get isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  async complete(request: AiCompletionRequest): Promise<string> {
    if (!this.isConfigured) {
      throw new AiProviderError(
        this.id,
        'auth',
        'DEEPSEEK_API_KEY no está configurada',
      );
    }

    try {
      const { data } = await firstValueFrom(
        this.httpService.post<DeepSeekResponse>(
          `${this.baseUrl}/chat/completions`,
          {
            model: this.model,
            messages: [
              { role: 'system', content: request.system },
              { role: 'user', content: request.user },
            ],
            response_format: { type: 'json_object' },
            temperature: request.temperature,
            max_tokens: request.maxTokens,
          },
          {
            headers: {
              Authorization: `Bearer ${this.apiKey}`,
              'Content-Type': 'application/json',
            },
            timeout: this.timeoutMs,
          },
        ),
      );

      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        throw new AiProviderError(
          this.id,
          'invalid_response',
          'DeepSeek devolvió una respuesta vacía',
        );
      }

      return content;
    } catch (error) {
      throw this.toProviderError(error);
    }
  }

  private toProviderError(error: unknown): AiProviderError {
    if (error instanceof AiProviderError) {
      return error;
    }

    const status = (error as { response?: { status?: number } })?.response
      ?.status;
    const code = (error as { code?: string })?.code;

    if (status === 401 || status === 403) {
      return new AiProviderError(
        this.id,
        'auth',
        `DeepSeek rechazó la API key (HTTP ${status})`,
      );
    }

    if (status === 429) {
      return new AiProviderError(
        this.id,
        'rate_limit',
        'DeepSeek alcanzó el límite de solicitudes (HTTP 429)',
      );
    }

    if (code === 'ECONNABORTED' || code === 'ETIMEDOUT') {
      return new AiProviderError(
        this.id,
        'timeout',
        'DeepSeek agotó el tiempo de espera',
      );
    }

    this.logger.error(
      `DeepSeek request failed: ${(error as Error).message}`,
    );

    return new AiProviderError(
      this.id,
      'network',
      `No se pudo completar la petición a DeepSeek: ${(error as Error).message}`,
    );
  }
}
