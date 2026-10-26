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

const REASONING_EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;

export type MiniMaxReasoningEffort = (typeof REASONING_EFFORTS)[number];

/**
 * Multiplies the requested completion budget so the reasoning tokens of the
 * M3 family do not eat the whole allowance before the answer is written.
 */
const REASONING_HEADROOM_FACTOR = 2;

interface MiniMaxResponse {
  choices?: {
    message?: {
      content?: string;
    };
  }[];
}

/**
 * MiniMax OpenAI-compatible API (https://api.minimax.io/v1).
 *
 * Two provider quirks are handled here:
 *
 * - `response_format` is NOT supported by the current models (only by the
 *   legacy `MiniMax-Text-01`), so the request must not send it. JSON output
 *   relies on the prompt plus the fence stripping done in `AiService`.
 * - Every current model is a reasoning model: `thinking` is on by default,
 *   `MiniMax-M3.1-Flash` always thinks (it rejects `thinking: disabled`) and
 *   the M2 family cannot turn it off. The request therefore never sends
 *   `thinking`, and `reasoning_effort` is only forwarded for the M3 family,
 *   which is the one that supports it.
 */
@Injectable()
export class MiniMaxProvider implements AiProvider {
  readonly id: AiProviderId = 'minimax';
  readonly displayName = 'MiniMax';

  private readonly logger = new Logger(MiniMaxProvider.name);
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly model: string;
  private readonly timeoutMs: number;
  private readonly reasoningEffort?: MiniMaxReasoningEffort;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.apiKey = this.configService.get<string>('MINIMAX_API_KEY') ?? '';
    this.baseUrl = (
      this.configService.get<string>('MINIMAX_BASE_URL') ??
      'https://api.minimax.io/v1'
    ).replace(/\/+$/, '');
    this.model =
      this.configService.get<string>('MINIMAX_MODEL') ?? 'MiniMax-M3.1-Flash';
    this.timeoutMs =
      this.configService.get<number>('AI_TIMEOUT_MS') ?? DEFAULT_AI_TIMEOUT_MS;
    this.reasoningEffort = this.resolveReasoningEffort();
  }

  get isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  async complete(request: AiCompletionRequest): Promise<string> {
    if (!this.isConfigured) {
      throw new AiProviderError(
        this.id,
        'auth',
        'MINIMAX_API_KEY no está configurada',
      );
    }

    const body: Record<string, unknown> = {
      model: this.model,
      messages: [
        { role: 'system', content: request.system },
        { role: 'user', content: request.user },
      ],
      max_completion_tokens: request.maxTokens * REASONING_HEADROOM_FACTOR,
      temperature: request.temperature,
    };

    if (this.reasoningEffort) {
      body.reasoning_effort = this.reasoningEffort;
    }

    try {
      const { data } = await firstValueFrom(
        this.httpService.post<MiniMaxResponse>(
          `${this.baseUrl}/chat/completions`,
          body,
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
          'MiniMax devolvió una respuesta vacía',
        );
      }

      return content;
    } catch (error) {
      throw this.toProviderError(error);
    }
  }

  /**
   * `reasoning_effort` is only accepted by the M3 family. The M2 models
   * always think and reject the parameter, so it is dropped for them.
   */
  private resolveReasoningEffort(): MiniMaxReasoningEffort | undefined {
    const configured = (
      this.configService.get<string>('MINIMAX_REASONING_EFFORT') ?? ''
    )
      .trim()
      .toLowerCase();

    if (!configured) {
      return undefined;
    }

    if (!REASONING_EFFORTS.includes(configured as MiniMaxReasoningEffort)) {
      this.logger.warn(
        `MINIMAX_REASONING_EFFORT="${configured}" no es válido (${REASONING_EFFORTS.join(', ')}). Se usará el valor por defecto del proveedor.`,
      );
      return undefined;
    }

    if (!this.model.startsWith('MiniMax-M3')) {
      this.logger.warn(
        `MINIMAX_REASONING_EFFORT se ignora: el modelo "${this.model}" no admite reasoning_effort (solo la familia MiniMax-M3*).`,
      );
      return undefined;
    }

    return configured as MiniMaxReasoningEffort;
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
        `MiniMax rechazó la API key (HTTP ${status})`,
      );
    }

    if (status === 429) {
      return new AiProviderError(
        this.id,
        'rate_limit',
        'MiniMax alcanzó el límite de solicitudes (HTTP 429)',
      );
    }

    if (code === 'ECONNABORTED' || code === 'ETIMEDOUT') {
      return new AiProviderError(
        this.id,
        'timeout',
        'MiniMax agotó el tiempo de espera',
      );
    }

    this.logger.error(
      `MiniMax request failed: ${(error as Error).message}`,
    );

    return new AiProviderError(
      this.id,
      'network',
      `No se pudo completar la petición a MiniMax: ${(error as Error).message}`,
    );
  }
}
