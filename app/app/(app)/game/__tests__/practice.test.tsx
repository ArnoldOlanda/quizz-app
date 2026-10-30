import fs from 'fs';
import path from 'path';

import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import PracticeScreen from '../practice/[quizId]';
import { AnswerOption, Difficulty, type Question, type Quiz } from '@/types';

const mockRouterReplace = jest.fn();

const mockUseQuiz = jest.fn();
const mockUseQuestions = jest.fn();

jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockRouterReplace(...args),
    push: (...args: unknown[]) => mockRouterReplace(...args),
  },
  useRouter: () => ({
    replace: (...args: unknown[]) => mockRouterReplace(...args),
  }),
  useLocalSearchParams: () => ({ quizId: 'quiz-1' }),
}));

jest.mock('@/hooks/use-quiz', () => ({
  useQuiz: (...args: unknown[]) => mockUseQuiz(...args),
  useQuestions: (...args: unknown[]) => mockUseQuestions(...args),
}));

jest.mock('react-native-safe-area-context', () => {
  const safeAreaMock = jest.requireActual<{ default: unknown }>(
    'react-native-safe-area-context/jest/mock'
  );

  return safeAreaMock.default;
});

const INSETS = { top: 47, right: 0, bottom: 34, left: 0 };

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: INSETS,
};

const EMOJI_PATTERN =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/u;

const FEEDBACK_DELAY_MS = 1800;

function makeQuestion(
  id: string,
  question: string,
  options: [string, string, string, string],
  answer: AnswerOption
): Question {
  return {
    id,
    question,
    optionA: options[0],
    optionB: options[1],
    optionC: options[2],
    optionD: options[3],
    answer,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

const QUESTIONS: Question[] = [
  makeQuestion(
    'q1',
    '¿Cuál es la capital de Italia?',
    ['Paris', 'Berlin', 'Roma', 'Madrid'],
    AnswerOption.C
  ),
  makeQuestion(
    'q2',
    '¿Cuál es la capital de Francia?',
    ['París', 'Lyon', 'Marsella', 'Niza'],
    AnswerOption.A
  ),
  makeQuestion(
    'q3',
    '¿Cuál es la capital de España?',
    ['Lisboa', 'Madrid', 'Roma', 'Berlín'],
    AnswerOption.B
  ),
];

const QUIZ: Quiz = {
  id: 'quiz-1',
  name: 'Trivia de Ada',
  difficulty: Difficulty.EASY,
  category: null,
  user: null,
  questions: QUESTIONS,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function renderPractice() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <PracticeScreen />
    </SafeAreaProvider>
  );
}

function sourceOfScreen(): string {
  return fs.readFileSync(
    path.join(__dirname, '..', 'practice', '[quizId].tsx'),
    'utf8'
  );
}

/** Answers the current question and moves on with the "Siguiente" action. */
function answerAndContinue(optionName: RegExp) {
  fireEvent.press(screen.getByRole('button', { name: optionName }));
  fireEvent.press(screen.getByRole('button', { name: 'Siguiente' }));
}

describe('PracticeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();

    mockUseQuiz.mockReturnValue({ data: QUIZ, isLoading: false });
    mockUseQuestions.mockReturnValue({ data: QUESTIONS, isLoading: false });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows the round position and states that there is no time limit', () => {
    renderPractice();

    expect(screen.getByText('Pregunta 1 de 3')).toBeTruthy();
    expect(screen.getByText('Sin límite')).toBeTruthy();
  });

  it('renders the four options with their letter and their text', () => {
    renderPractice();

    expect(screen.getAllByRole('button', { name: /^Opción/ })).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Opción A: Paris' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Opción B: Berlin' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Opción C: Roma' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Opción D: Madrid' })).toBeTruthy();
    expect(screen.getByText('¿Cuál es la capital de Italia?')).toBeTruthy();
  });

  it('records the pressed answer and writes the outcome with the correct text', () => {
    renderPractice();

    fireEvent.press(screen.getByRole('button', { name: 'Opción B: Berlin' }));

    expect(screen.getByText('Incorrecto')).toBeTruthy();
    expect(
      screen.getByText('La respuesta correcta era: Roma')
    ).toBeTruthy();
    expect(screen.getByLabelText('Opción C: Roma. Correcta')).toBeTruthy();
    expect(screen.getByLabelText('Opción B: Berlin. Incorrecta')).toBeTruthy();
  });

  it('writes the correct outcome when the right option is pressed', () => {
    renderPractice();

    fireEvent.press(screen.getByRole('button', { name: 'Opción C: Roma' }));

    expect(screen.getByText('Correcto')).toBeTruthy();
    expect(screen.getByLabelText('Opción C: Roma. Correcta')).toBeTruthy();
  });

  it('records the pressed answer only once', () => {
    renderPractice();

    fireEvent.press(screen.getByRole('button', { name: 'Opción B: Berlin' }));
    fireEvent.press(
      screen.getByRole('button', { name: 'Opción C: Roma. Correcta' })
    );

    expect(screen.getByText('Incorrecto')).toBeTruthy();
    expect(screen.getByLabelText('Opción B: Berlin. Incorrecta')).toBeTruthy();
  });

  it('advances to the next question with the Siguiente action', () => {
    renderPractice();

    fireEvent.press(screen.getByRole('button', { name: 'Opción B: Berlin' }));
    fireEvent.press(screen.getByRole('button', { name: 'Siguiente' }));

    expect(screen.getByText('Pregunta 2 de 3')).toBeTruthy();
    expect(screen.getByText('¿Cuál es la capital de Francia?')).toBeTruthy();
  });

  it('advances automatically after the feedback delay', () => {
    renderPractice();

    fireEvent.press(screen.getByRole('button', { name: 'Opción B: Berlin' }));

    act(() => {
      jest.advanceTimersByTime(FEEDBACK_DELAY_MS - 1);
    });

    expect(screen.getByText('Pregunta 1 de 3')).toBeTruthy();

    act(() => {
      jest.advanceTimersByTime(1);
    });

    expect(screen.getByText('Pregunta 2 de 3')).toBeTruthy();
  });

  it('announces the three figures and the written review of the round', () => {
    renderPractice();

    answerAndContinue(/Opción B: Berlin/);
    answerAndContinue(/Opción A: París/);
    answerAndContinue(/Opción B: Madrid/);

    expect(screen.getByText('¡Práctica terminada!')).toBeTruthy();
    expect(screen.getByText('Trivia de Ada')).toBeTruthy();

    const figures = screen.getByTestId('practice-figures');
    expect(within(figures).getByText('Correctas')).toBeTruthy();
    expect(within(figures).getByText('Incorrectas')).toBeTruthy();
    expect(within(figures).getByText('Precisión')).toBeTruthy();
    expect(within(figures).getByText('2')).toBeTruthy();
    expect(within(figures).getByText('1')).toBeTruthy();
    expect(within(figures).getByText('67%')).toBeTruthy();

    expect(screen.getByText('Tu respuesta: B — Berlin')).toBeTruthy();
    expect(screen.getByText('Correcta: C — Roma')).toBeTruthy();
    expect(screen.getByText('Tu respuesta: A — París')).toBeTruthy();
    expect(screen.getByText('Correcta: A — París')).toBeTruthy();
  });

  it('restarts the round from the first question', () => {
    renderPractice();

    answerAndContinue(/Opción B: Berlin/);
    answerAndContinue(/Opción A: París/);
    answerAndContinue(/Opción B: Madrid/);

    fireEvent.press(screen.getByRole('button', { name: 'Otra vez' }));

    expect(screen.getByText('Pregunta 1 de 3')).toBeTruthy();
    expect(screen.queryByText('¡Práctica terminada!')).toBeNull();
  });

  it('leaves the practice from the exit action', () => {
    renderPractice();

    fireEvent.press(screen.getByRole('button', { name: 'Salir' }));

    expect(mockRouterReplace).toHaveBeenCalledWith('/(app)');
  });

  it('returns home from the results footer action', () => {
    renderPractice();

    answerAndContinue(/Opción B: Berlin/);
    answerAndContinue(/Opción A: París/);
    answerAndContinue(/Opción B: Madrid/);

    fireEvent.press(screen.getByRole('button', { name: 'Volver al inicio' }));

    expect(mockRouterReplace).toHaveBeenCalledWith('/(app)');
  });

  it('shows the empty state when the quiz has no questions', () => {
    mockUseQuestions.mockReturnValue({ data: [], isLoading: false });

    renderPractice();

    expect(screen.getByText('No hay preguntas')).toBeTruthy();
    expect(screen.getByText('Este quiz no tiene preguntas todavía.')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Volver al inicio' })
    ).toBeTruthy();
  });

  it('shows the loading state while the questions are on their way', () => {
    mockUseQuiz.mockReturnValue({ data: undefined, isLoading: true });
    mockUseQuestions.mockReturnValue({ data: undefined, isLoading: true });

    renderPractice();

    expect(screen.getByText('Cargando quiz...')).toBeTruthy();
  });

  it('reads every color and type value from the design tokens', () => {
    const source = sourceOfScreen();

    expect(source).not.toMatch(/constants\/theme/);
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toMatch(/rgba?\(/);
    expect(source).not.toMatch(/shadow(Opacity|Radius|Color|Offset)/);
    expect(source).not.toMatch(/elevation/);
  });

  it('carries no emoji', () => {
    expect(EMOJI_PATTERN.test(sourceOfScreen())).toBe(false);
  });
});
