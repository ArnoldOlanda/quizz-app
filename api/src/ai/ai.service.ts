import {
  Injectable,
  Logger,
  HttpException,
  InternalServerErrorException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { Answer } from '../question/enums/answer.enum';

export interface GeneratedQuestion {
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  answer: Answer;
}

interface DeepseekResponse {
  choices: {
    message: {
      content: string;
    };
  }[];
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly apiKey: string;
  private readonly apiUrl =
    'https://api.deepseek.com/v1/chat/completions';

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.apiKey = this.configService.get<string>('DEEPSEEK_API_KEY') ?? '';
  }

  async generateQuestions(
    topic: string,
    count: number,
    difficulty?: string,
  ): Promise<GeneratedQuestion[]> {
    if (!this.apiKey) {
      throw new InternalServerErrorException(
        'DEEPSEEK_API_KEY no está configurada',
      );
    }

    const systemPrompt = `Eres un asistente experto en crear preguntas de quiz. Genera preguntas en español con 4 opciones de respuesta (A, B, C, D) y marca la correcta.

Devuelve exclusivamente un objeto JSON con el siguiente schema exacto:
{
  "questions": [
    {
      "question": "texto de la pregunta",
      "optionA": "texto opción A",
      "optionB": "texto opción B",
      "optionC": "texto opción C",
      "optionD": "texto opción D",
      "answer": "A" | "B" | "C" | "D"
    }
  ]
}

Reglas:
- Las 4 opciones deben ser verosímiles y la correcta debe ser realmente correcta.
- La respuesta correcta debe ser clara e inequívoca.
- Las preguntas deben ser apropiadas para la dificultad indicada.`;

    const userPrompt = `Generá ${count} preguntas de dificultad "${difficulty || 'media'}" sobre el tema: "${topic}".
Asegurate de devolver exactamente ${count} preguntas en el array "questions".`;

    this.logger.log(
      `Generating ${count} questions about "${topic}" (difficulty: ${difficulty || 'not specified'})`,
    );

    try {
      const { data } = await firstValueFrom(
        this.httpService.post<DeepseekResponse>(
          this.apiUrl,
          {
            model: 'deepseek-chat',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            response_format: { type: 'json_object' },
            temperature: 0.8,
            max_tokens: 4096,
          },
          {
            headers: {
              Authorization: `Bearer ${this.apiKey}`,
              'Content-Type': 'application/json',
            },
            timeout: 30_000,
          },
        ),
      );

      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        throw new InternalServerErrorException(
          'La API de IA devolvió una respuesta vacía',
        );
      }

      const parsed = JSON.parse(content);
      const questions = parsed.questions ?? parsed;

      if (!Array.isArray(questions) || questions.length === 0) {
        throw new InternalServerErrorException(
          'La respuesta de IA no contiene preguntas válidas',
        );
      }

      const validated = questions.map(
        (q: Record<string, unknown>, i: number) => {
          if (
            !q.question ||
            !q.optionA ||
            !q.optionB ||
            !q.optionC ||
            !q.optionD ||
            !q.answer
          ) {
            throw new InternalServerErrorException(
              `La pregunta ${i + 1} generada por IA no tiene el formato esperado`,
            );
          }

          const answer = String(q.answer).toUpperCase() as Answer;
          if (![Answer.A, Answer.B, Answer.C, Answer.D].includes(answer)) {
            throw new InternalServerErrorException(
              `La pregunta ${i + 1} tiene una respuesta inválida: "${q.answer}"`,
            );
          }

          return {
            question: String(q.question).slice(0, 255),
            optionA: String(q.optionA).slice(0, 255),
            optionB: String(q.optionB).slice(0, 255),
            optionC: String(q.optionC).slice(0, 255),
            optionD: String(q.optionD).slice(0, 255),
            answer,
          };
        },
      );

      this.logger.log(`Successfully generated ${validated.length} questions`);
      return validated;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      if ((error as { response?: { status?: number } })?.response?.status === 401) {
        throw new InternalServerErrorException(
          'API key de Deepseek inválida',
        );
      }

      if ((error as { code?: string })?.code === 'ECONNABORTED') {
        throw new InternalServerErrorException(
          'La conexión con la API de Deepseek excedió el tiempo de espera',
        );
      }

      this.logger.error(
        `Error generating questions: ${(error as Error).message}`,
      );
      throw new InternalServerErrorException(
        'Error al generar preguntas con IA',
      );
    }
  }
}
