export type AiProviderId = 'deepseek' | 'minimax';

export interface AiCompletionRequest {
  /** System prompt: defines the role and the output contract. */
  system: string;
  /** User prompt: the concrete task. */
  user: string;
  /** Maximum tokens allowed for the completion. */
  maxTokens: number;
  /** Sampling temperature. */
  temperature: number;
}

/**
 * Transport-level contract for an AI backend.
 *
 * Providers only speak HTTP: they own the endpoint, the credentials and the
 * model, and they return the raw assistant content. Prompting, parsing and
 * validation live in `AiService` so every provider behaves the same way.
 */
export interface AiProvider {
  readonly id: AiProviderId;
  readonly displayName: string;
  /** Whether an API key is configured for this provider. */
  readonly isConfigured: boolean;
  /** Runs a completion and returns the raw assistant message content. */
  complete(request: AiCompletionRequest): Promise<string>;
}

export type AiProviderErrorKind =
  | 'auth'
  | 'rate_limit'
  | 'timeout'
  | 'network'
  | 'invalid_response';

/**
 * Provider-agnostic failure. `AiService` translates it into the HTTP error
 * surfaced to the client, so provider-specific wording never leaks out.
 */
export class AiProviderError extends Error {
  constructor(
    readonly providerId: AiProviderId,
    readonly kind: AiProviderErrorKind,
    message: string,
  ) {
    super(message);
    this.name = 'AiProviderError';
  }
}

export const DEFAULT_AI_TIMEOUT_MS = 90_000;
export const DEFAULT_AI_MAX_TOKENS = 4096;
export const DEFAULT_AI_TEMPERATURE = 0.8;
