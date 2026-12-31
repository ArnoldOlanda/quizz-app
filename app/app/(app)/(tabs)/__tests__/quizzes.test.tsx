import fs from 'fs';
import path from 'path';
import type { ReactNode } from 'react';

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import {
  RefreshControl,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import QuizzesScreen from '../quizzes';
import { useConfirmStore } from '@/stores/confirm.store';
import { AnswerOption, Difficulty, type Question, type Quiz } from '@/types';

const mockRouterPush = jest.fn();
const mockMutate = jest.fn();
const mockRefetch = jest.fn();
const mockOpenCreate = jest.fn();
const mockOpenEdit = jest.fn();
const mockQuizzesState: { data: Quiz[]; isLoading: boolean } = {
  data: [],
  isLoading: false,
};

jest.mock('@/hooks/use-quiz', () => ({
  useQuizzes: () => ({
    data: mockQuizzesState.data,
    isLoading: mockQuizzesState.isLoading,
    isRefetching: false,
    refetch: mockRefetch,
  }),
  useDeleteQuiz: () => ({
    mutate: mockMutate,
  }),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockRouterPush,
  }),
  // The legacy screen navigates through `Link`. The stub keeps the tree
  // renderable so the assertions report the real behavior instead of a
  // crash while the screen is still on the frozen palette.
  Link: ({ children }: { children: ReactNode }) => children,
}));

// The quiz data is collected in a bottom sheet now, so the library opens
// that sheet through the store instead of pushing the authoring route.
jest.mock('@/stores/quiz-sheet.store', () => ({
  useQuizSheetStore: (
    selector: (state: {
      openCreate: () => void;
      openEdit: (quizId: string) => void;
    }) => unknown
  ) =>
    selector({
      openCreate: mockOpenCreate,
      openEdit: mockOpenEdit,
    }),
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

function makeQuestion(id: string): Question {
  return {
    id,
    question: `Pregunta ${id}`,
    optionA: 'A',
    optionB: 'B',
    optionC: 'C',
    optionD: 'D',
    answer: AnswerOption.A,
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

const EASY_QUIZ = makeQuiz({
  id: 'quiz-1',
  name: 'Trivia de Ada',
  difficulty: Difficulty.EASY,
  category: {
    id: 'cat-1',
    name: 'Ciencia',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  questions: [makeQuestion('q1'), makeQuestion('q2'), makeQuestion('q3')],
});

const MEDIUM_QUIZ = makeQuiz({
  id: 'quiz-2',
  name: 'Historia del arte',
  difficulty: Difficulty.MEDIUM,
  questions: [makeQuestion('q4')],
});

function renderQuizzes() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QuizzesScreen />
    </SafeAreaProvider>
  );
}

function styleOf(element: ReactTestInstance): ViewStyle {
  return StyleSheet.flatten(element.props.style as StyleProp<ViewStyle>) as ViewStyle;
}

describe('QuizzesScreen', () => {
  beforeEach(() => {
    useConfirmStore.setState({ request: null });
    jest.clearAllMocks();

    mockQuizzesState.data = [EASY_QUIZ, MEDIUM_QUIZ];
    mockQuizzesState.isLoading = false;
  });

  it('shows the compact header with the title and the real count line', () => {
    renderQuizzes();

    expect(screen.getByRole('header')).toHaveTextContent('Mis quizzes');
    expect(screen.getByText('2 quizzes en tu biblioteca')).toBeTruthy();
  });

  it('writes the count line in the singular', () => {
    mockQuizzesState.data = [EASY_QUIZ];

    renderQuizzes();

    expect(screen.getByText('1 quiz en tu biblioteca')).toBeTruthy();
  });

  it('reserves the top safe area inset instead of hardcoding a top padding', () => {
    renderQuizzes();

    expect(styleOf(screen.getByTestId('quizzes-header')).paddingTop).toBe(
      INSETS.top
    );
    expect(styleOf(screen.getByTestId('quizzes-header')).paddingTop).not.toBe(60);
  });

  it('renders every quiz as a row with its name, difficulty and question count', () => {
    renderQuizzes();

    expect(screen.getByText('Trivia de Ada')).toBeTruthy();
    expect(screen.getByText('Historia del arte')).toBeTruthy();
    expect(screen.getByLabelText('Dificultad fácil')).toBeTruthy();
    expect(screen.getByLabelText('Dificultad media')).toBeTruthy();
    expect(screen.getByText(/Ciencia · 3 preguntas/)).toBeTruthy();
    expect(screen.getByText('1 pregunta')).toBeTruthy();
  });

  it('opens the quiz detail when its row is pressed', () => {
    renderQuizzes();

    fireEvent.press(screen.getByText('Trivia de Ada'));

    expect(mockRouterPush).toHaveBeenCalledWith('/(app)/quiz/quiz-1');
  });

  it('creates a quiz from the header action', () => {
    renderQuizzes();

    fireEvent.press(screen.getByRole('button', { name: 'Crear quiz' }));

    expect(mockOpenCreate).toHaveBeenCalledTimes(1);
    expect(mockRouterPush).not.toHaveBeenCalled();
  });

  it('offers the four difficulty filters', () => {
    renderQuizzes();

    expect(screen.getByLabelText('Todos')).toBeTruthy();
    expect(screen.getByLabelText('Fácil')).toBeTruthy();
    expect(screen.getByLabelText('Media')).toBeTruthy();
    expect(screen.getByLabelText('Difícil')).toBeTruthy();
  });

  it('filters the list by the selected difficulty', () => {
    renderQuizzes();

    fireEvent.press(screen.getByLabelText('Fácil'));

    expect(screen.getByText('Trivia de Ada')).toBeTruthy();
    expect(screen.queryByText('Historia del arte')).toBeNull();
  });

  it('announces the active filter as selected', () => {
    renderQuizzes();

    expect(screen.getByLabelText('Todos')).toBeSelected();

    fireEvent.press(screen.getByLabelText('Media'));

    expect(screen.getByLabelText('Media')).toBeSelected();
    expect(screen.getByLabelText('Todos')).not.toBeSelected();
  });

  it('keeps the pull to refresh control on the list', () => {
    renderQuizzes();

    const refreshControl = screen.UNSAFE_getByType(RefreshControl);

    expect(refreshControl.props.onRefresh).toBeDefined();
    expect(refreshControl.props.refreshing).toBe(false);
  });

  it('refetches the quizzes once when the list is pulled to refresh', async () => {
    mockRefetch.mockResolvedValue({});
    renderQuizzes();

    const onRefresh = screen.UNSAFE_getByType(RefreshControl).props.onRefresh;
    await onRefresh();

    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it('shows the edit and delete actions inline on every row', () => {
    renderQuizzes();

    expect(screen.getByRole('button', { name: 'Editar Trivia de Ada' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Eliminar Trivia de Ada' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Editar Historia del arte' })).toBeTruthy();
    expect(screen.queryByLabelText(/Más opciones/)).toBeNull();
  });

  it('edits the quiz from its inline action', () => {
    renderQuizzes();

    fireEvent.press(screen.getByRole('button', { name: 'Editar Trivia de Ada' }));

    expect(mockOpenEdit).toHaveBeenCalledWith('quiz-1');
    expect(mockRouterPush).not.toHaveBeenCalled();
  });

  it('asks for confirmation before deleting the quiz', async () => {
    renderQuizzes();

    fireEvent.press(screen.getByRole('button', { name: 'Eliminar Trivia de Ada' }));

    expect(useConfirmStore.getState().request).toMatchObject({
      title: 'Eliminar quiz',
      message: expect.stringContaining('Trivia de Ada'),
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    expect(mockMutate).not.toHaveBeenCalled();

    await act(async () => {
      useConfirmStore.getState().resolve(true);
    });

    expect(mockMutate).toHaveBeenCalledWith('quiz-1');
  });

  it('keeps the quiz when the deletion is cancelled', async () => {
    renderQuizzes();

    fireEvent.press(screen.getByRole('button', { name: 'Eliminar Trivia de Ada' }));
    await act(async () => {
      useConfirmStore.getState().resolve(false);
    });

    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('shows the empty library state with the create action', () => {
    mockQuizzesState.data = [];

    renderQuizzes();

    expect(screen.getByText('Tu biblioteca está vacía')).toBeTruthy();
    expect(screen.getByText('Tu biblioteca de juegos')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Crear mi primer quiz' }));

    expect(mockOpenCreate).toHaveBeenCalledTimes(1);
    expect(mockRouterPush).not.toHaveBeenCalled();
  });

  it('shows the filtered empty state when no quiz matches the filter', () => {
    renderQuizzes();

    fireEvent.press(screen.getByLabelText('Difícil'));

    expect(screen.getByText('Nada en este filtro')).toBeTruthy();
    expect(screen.getByText('Prueba con otra dificultad.')).toBeTruthy();
  });

  it('reads every color and type value from the design tokens', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'quizzes.tsx'),
      'utf8'
    );

    expect(source).not.toMatch(/constants\/theme/);
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toMatch(/rgba?\(/);
    expect(source).not.toMatch(/shadow(Opacity|Radius|Color|Offset)/);
    expect(source).not.toMatch(/elevation/);
    expect(source).not.toMatch(/textTransform/);
  });
});
