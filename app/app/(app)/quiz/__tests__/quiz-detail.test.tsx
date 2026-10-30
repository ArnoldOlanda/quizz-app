import fs from 'fs';
import path from 'path';

import { render, screen } from '@testing-library/react-native';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import QuizDetailScreen from '../[id]';
import { AnswerOption, Difficulty, type Question, type Quiz } from '@/types';

const mockUseQuiz = jest.fn();

jest.mock('@/hooks/use-quiz', () => ({
  useQuiz: (...args: unknown[]) => mockUseQuiz(...args),
}));

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'quiz-1' }),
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

function makeQuestion(id: string, answer: AnswerOption): Question {
  return {
    id,
    question: `Pregunta ${id}`,
    optionA: 'Paris',
    optionB: 'Berlin',
    optionC: 'Roma',
    optionD: 'Madrid',
    answer,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

function makeQuiz(overrides: Partial<Quiz> = {}): Quiz {
  return {
    id: 'quiz-1',
    name: 'Trivia de Ada',
    difficulty: Difficulty.EASY,
    category: null,
    user: null,
    questions: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

const QUIZ = makeQuiz({
  questions: [
    makeQuestion('q1', AnswerOption.C),
    makeQuestion('q2', AnswerOption.A),
  ],
});

function renderDetail() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QuizDetailScreen />
    </SafeAreaProvider>
  );
}

function styleOf(element: ReactTestInstance): ViewStyle {
  return StyleSheet.flatten(element.props.style as StyleProp<ViewStyle>) as ViewStyle;
}

describe('QuizDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockUseQuiz.mockReturnValue({ data: QUIZ, isLoading: false });
  });

  it('shows the quiz name in the compact header', () => {
    renderDetail();

    expect(screen.getByRole('header')).toHaveTextContent('Trivia de Ada');
  });

  it('reserves the top safe area inset instead of hardcoding a top padding', () => {
    renderDetail();

    expect(styleOf(screen.getByTestId('quiz-detail-header')).paddingTop).toBe(
      INSETS.top
    );
    expect(styleOf(screen.getByTestId('quiz-detail-header')).paddingTop).not.toBe(
      60
    );
  });

  it('states the difficulty and the category of the quiz', () => {
    mockUseQuiz.mockReturnValue({
      data: makeQuiz({
        difficulty: Difficulty.HARD,
        category: {
          id: 'cat-1',
          name: 'Ciencia',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
        questions: [makeQuestion('q1', AnswerOption.C)],
      }),
      isLoading: false,
    });

    renderDetail();

    expect(screen.getByLabelText('Dificultad difícil')).toBeTruthy();
    expect(screen.getByText('Ciencia')).toBeTruthy();
  });

  it('counts the questions of the quiz', () => {
    renderDetail();

    expect(screen.getByText('Preguntas (2)')).toBeTruthy();
  });

  it('lists every question with its number and its text', () => {
    renderDetail();

    expect(screen.getByText('1. Pregunta q1')).toBeTruthy();
    expect(screen.getByText('2. Pregunta q2')).toBeTruthy();
  });

  it('lists the four options of every question', () => {
    renderDetail();

    expect(screen.getByLabelText('Opción A: Paris')).toBeTruthy();
    expect(screen.getAllByLabelText('Opción B: Berlin')).toHaveLength(2);
    expect(screen.getByLabelText('Opción C: Roma')).toBeTruthy();
    expect(screen.getAllByLabelText('Opción D: Madrid')).toHaveLength(2);
  });

  it('marks the correct option with a written sign and no symbol', () => {
    renderDetail();

    expect(screen.getAllByText('Correcta')).toHaveLength(2);
    expect(screen.getByLabelText('Opción C: Roma. Correcta')).toBeTruthy();
    expect(screen.queryByText('✓')).toBeNull();
  });

  it('never offers the options as buttons on a read only screen', () => {
    renderDetail();

    expect(screen.queryByRole('button', { name: 'Opción A: Paris' })).toBeNull();
  });

  it('shows the empty state when the quiz has no questions', () => {
    mockUseQuiz.mockReturnValue({
      data: makeQuiz({ questions: [] }),
      isLoading: false,
    });

    renderDetail();

    expect(screen.getByText('Este quiz no tiene preguntas')).toBeTruthy();
  });

  it('reports a quiz that does not exist', () => {
    mockUseQuiz.mockReturnValue({ data: undefined, isLoading: false });

    renderDetail();

    expect(screen.getByText('Quiz no encontrado')).toBeTruthy();
  });

  it('reads every color and type value from the design tokens', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', '[id].tsx'),
      'utf8'
    );

    expect(source).not.toMatch(/constants\/theme/);
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toMatch(/rgba?\(/);
    expect(source).not.toMatch(/shadow(Opacity|Radius|Color|Offset)/);
    expect(source).not.toMatch(/elevation/);
  });
});
