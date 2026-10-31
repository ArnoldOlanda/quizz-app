import fs from 'fs';
import path from 'path';

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert, StyleSheet, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import EditQuizScreen from '../edit/[id]';
import { colors } from '@/constants/design-system';
import { AnswerOption, Difficulty, type Question, type Quiz } from '@/types';

/**
 * The authoring hooks are mocked so the suite drives the screen through its
 * public interface only: the hooks are the boundary the screen talks to.
 */
const mockRouterBack = jest.fn();
const mockRouterPush = jest.fn();
const mockUpdateQuizMutate = jest.fn();
const mockCreateQuestionMutateAsync = jest.fn();
const mockUpdateQuestionMutateAsync = jest.fn();
const mockDeleteQuestionMutateAsync = jest.fn();

const mockState: {
  data: Quiz | undefined;
  isLoading: boolean;
  updateQuizError: unknown;
} = {
  data: undefined,
  isLoading: false,
  updateQuizError: null,
};

// The factory resolves the mocks lazily: the hoisted factory runs before the
// module-level bindings are assigned.
jest.mock('expo-router', () => ({
  router: {
    back: (...args: unknown[]) => mockRouterBack(...args),
    push: (...args: unknown[]) => mockRouterPush(...args),
  },
  useLocalSearchParams: () => ({ id: 'quiz-1' }),
  useRouter: () => ({
    back: (...args: unknown[]) => mockRouterBack(...args),
    push: (...args: unknown[]) => mockRouterPush(...args),
  }),
}));

jest.mock('@/hooks/use-quiz', () => ({
  useQuiz: () => ({ data: mockState.data, isLoading: mockState.isLoading }),
  useUpdateQuiz: () => ({
    mutate: mockUpdateQuizMutate,
    isPending: false,
    error: mockState.updateQuizError,
  }),
  useCreateQuestion: () => ({
    mutateAsync: mockCreateQuestionMutateAsync,
    isPending: false,
    error: null,
  }),
  useUpdateQuestion: () => ({
    mutateAsync: mockUpdateQuestionMutateAsync,
    isPending: false,
    error: null,
  }),
  useDeleteQuestion: () => ({
    mutateAsync: mockDeleteQuestionMutateAsync,
    isPending: false,
    error: null,
  }),
}));

jest.mock('@/hooks/use-ai', () => ({
  useGenerateQuestions: () => ({
    mutate: jest.fn(),
    reset: jest.fn(),
    isPending: false,
    error: null,
  }),
}));

/**
 * The bottom sheet is replaced by an inert surface: the AI modal has its own
 * suite, and here it must not add its own difficulty options to the tree.
 */
jest.mock('@gorhom/bottom-sheet', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>(
    'react-native'
  );

  const BottomSheetModal = React.forwardRef(function BottomSheetModal(
    props: any,
    ref: any
  ) {
    React.useImperativeHandle(ref, () => ({
      present: jest.fn(),
      dismiss: jest.fn(),
      snapToIndex: jest.fn(),
    }));

    return React.createElement(View, { testID: 'ai-sheet' });
  });

  const BottomSheetView = (props: any) =>
    React.createElement(View, null, props.children);

  const BottomSheetBackdrop = () => null;

  return { BottomSheetModal, BottomSheetView, BottomSheetBackdrop };
});

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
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

const NEW_QUESTION_TEXT = '¿Cuál es la capital de Argentina?';

function makeQuestion(id: string, text: string): Question {
  return {
    id,
    question: text,
    optionA: 'Madrid',
    optionB: 'Lisboa',
    optionC: 'París',
    optionD: 'Roma',
    answer: AnswerOption.A,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

function makeQuiz(overrides: Partial<Quiz> = {}): Quiz {
  return {
    id: 'quiz-1',
    name: 'Trivia de Ada',
    difficulty: Difficulty.HARD,
    category: null,
    user: null,
    questions: [
      makeQuestion('q1', 'Pregunta q1'),
      makeQuestion('q2', 'Pregunta q2'),
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function styleOf(element: ReactTestInstance): ViewStyle {
  return (StyleSheet.flatten(element.props.style as StyleProp<ViewStyle>) ??
    {}) as ViewStyle;
}

function textStyleOf(element: ReactTestInstance): TextStyle {
  return (StyleSheet.flatten(element.props.style as StyleProp<TextStyle>) ??
    {}) as TextStyle;
}

function collectStrings(node: unknown, found: string[] = []): string[] {
  if (node === null || node === undefined) {
    return found;
  }

  if (typeof node === 'string') {
    found.push(node);
    return found;
  }

  if (Array.isArray(node)) {
    node.forEach((child) => collectStrings(child, found));
    return found;
  }

  const record = node as {
    children?: unknown;
    props?: { children?: unknown };
  };

  if (record.children) {
    collectStrings(record.children, found);
  }

  if (record.props?.children) {
    collectStrings(record.props.children, found);
  }

  return found;
}

function renderEdit() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <EditQuizScreen />
    </SafeAreaProvider>
  );
}

async function goToQuestionsStep() {
  fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));

  await waitFor(() => {
    expect(screen.getByText('Editar Preguntas')).toBeTruthy();
  });
}

beforeEach(() => {
  jest.clearAllMocks();

  mockState.data = makeQuiz();
  mockState.isLoading = false;
  mockState.updateQuizError = null;

  mockUpdateQuizMutate.mockImplementation((_payload: any, options: any) => {
    if (mockState.updateQuizError) {
      return;
    }

    options?.onSuccess?.({ id: 'quiz-1' });
  });

  mockCreateQuestionMutateAsync.mockResolvedValue({ id: 'question-new' });
  mockUpdateQuestionMutateAsync.mockResolvedValue({ id: 'q1' });
  mockDeleteQuestionMutateAsync.mockResolvedValue({});
});

describe('EditQuizScreen', () => {
  it('shows a busy indicator while the quiz is loading', () => {
    mockState.data = undefined;
    mockState.isLoading = true;

    renderEdit();

    expect(screen.getByTestId('edit-loading')).toBeTruthy();
    expect(screen.getByLabelText('Cargando')).toBeTruthy();
  });

  it('reports a quiz that does not exist', () => {
    mockState.data = undefined;
    mockState.isLoading = false;

    renderEdit();

    expect(screen.getByText('Quiz no encontrado')).toBeTruthy();
  });

  it('shows the compact header with the title and the basic information subtitle', () => {
    renderEdit();

    expect(screen.getByRole('header')).toHaveTextContent('Editar Quiz');
    expect(screen.getByText('Información básica')).toBeTruthy();
  });

  it('reserves the top safe area inset instead of hardcoding a top padding', () => {
    renderEdit();

    expect(styleOf(screen.getByTestId('edit-header')).paddingTop).toBe(
      INSETS.top
    );
    expect(styleOf(screen.getByTestId('edit-header')).paddingTop).not.toBe(60);
  });

  it('fills the form with the loaded quiz name and difficulty', () => {
    renderEdit();

    expect(screen.getByLabelText('Nombre del quiz').props.value).toBe(
      'Trivia de Ada'
    );
    expect(
      screen.getByRole('button', { name: 'Difícil' }).props.accessibilityState
        ?.selected
    ).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Media' }).props.accessibilityState
        ?.selected
    ).toBe(false);
  });

  it('shows the API failure as a written message on the red zone surface', async () => {
    mockState.updateQuizError = new Error('No se pudo actualizar el quiz');

    renderEdit();

    fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));

    await waitFor(() => {
      expect(screen.getByText('No se pudo actualizar el quiz')).toBeTruthy();
    });

    const band = screen.getByTestId('edit-api-error');

    expect(styleOf(band).backgroundColor).toBe(colors.dangerSurface);
    expect(
      textStyleOf(screen.getByText('No se pudo actualizar el quiz')).color
    ).toBe(colors.danger);
  });

  it('updates the quiz and moves to the questions step', async () => {
    renderEdit();

    fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));

    await waitFor(() => {
      expect(mockUpdateQuizMutate).toHaveBeenCalledTimes(1);
    });

    expect(mockUpdateQuizMutate.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        id: 'quiz-1',
        data: expect.objectContaining({
          name: 'Trivia de Ada',
          difficulty: Difficulty.HARD,
        }),
      })
    );

    await waitFor(() => {
      expect(screen.getByText('Editar Preguntas')).toBeTruthy();
    });
  });

  it('lists the loaded questions with the edit hint', async () => {
    renderEdit();

    await goToQuestionsStep();

    expect(screen.getByText('1. Pregunta q1')).toBeTruthy();
    expect(screen.getByText('2. Pregunta q2')).toBeTruthy();
    expect(screen.getAllByText('Tocá para editar')).toHaveLength(2);
    expect(screen.getByText('2 pregunta(s) · 0 eliminada(s)')).toBeTruthy();
  });

  it('puts the form in edit mode when a row is pressed', async () => {
    renderEdit();

    await goToQuestionsStep();

    fireEvent.press(screen.getByRole('button', { name: 'Editar pregunta 1' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Actualizar pregunta' })).toBeTruthy();
    });

    expect(screen.getByRole('button', { name: 'Cancelar edición' })).toBeTruthy();
    expect(screen.getByLabelText('Pregunta').props.value).toBe('Pregunta q1');
  });

  it('cancels the edition of a question', async () => {
    renderEdit();

    await goToQuestionsStep();

    fireEvent.press(screen.getByRole('button', { name: 'Editar pregunta 1' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Actualizar pregunta' })).toBeTruthy();
    });

    fireEvent.press(screen.getByRole('button', { name: 'Cancelar edición' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Agregar pregunta' })).toBeTruthy();
    });

    expect(
      screen.queryByRole('button', { name: 'Actualizar pregunta' })
    ).toBeNull();
  });

  it('marks the question that is being edited in writing', async () => {
    renderEdit();

    await goToQuestionsStep();

    fireEvent.press(screen.getByRole('button', { name: 'Editar pregunta 1' }));

    await waitFor(() => {
      expect(screen.getByText('Editando')).toBeTruthy();
    });
  });

  it('counts the removed questions in the header', async () => {
    renderEdit();

    await goToQuestionsStep();

    fireEvent.press(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

    await waitFor(() => {
      expect(screen.getByText('1 pregunta(s) · 1 eliminada(s)')).toBeTruthy();
    });
  });

  it('keeps the save disabled while the quiz has no question', async () => {
    mockState.data = makeQuiz({ questions: [] });

    renderEdit();

    await goToQuestionsStep();

    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeDisabled();
  });

  it('keeps the alert guard out of reach while the save is disabled', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    mockState.data = makeQuiz({ questions: [] });

    renderEdit();

    await goToQuestionsStep();

    fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(alertSpy).not.toHaveBeenCalled();
    expect(mockCreateQuestionMutateAsync).not.toHaveBeenCalled();

    alertSpy.mockRestore();
  });

  it('reports a failed save through the error alert', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    mockUpdateQuestionMutateAsync.mockRejectedValue(
      new Error('No se pudo guardar el quiz')
    );

    renderEdit();

    await goToQuestionsStep();

    fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        'Error',
        'No se pudo guardar el quiz'
      );
    });

    expect(mockRouterBack).not.toHaveBeenCalled();

    alertSpy.mockRestore();
  });

  it('creates the new questions, updates the existing ones, deletes the removed ones and goes back', async () => {
    renderEdit();

    await goToQuestionsStep();

    // A new question, added through the shared form.
    fireEvent.changeText(screen.getByLabelText('Pregunta'), NEW_QUESTION_TEXT);
    fireEvent.changeText(screen.getByLabelText('Opción A'), 'Buenos Aires');
    fireEvent.changeText(screen.getByLabelText('Opción B'), 'Córdoba');
    fireEvent.changeText(screen.getByLabelText('Opción C'), 'Rosario');
    fireEvent.changeText(screen.getByLabelText('Opción D'), 'Mendoza');
    fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

    await waitFor(() => {
      expect(screen.getByText(`3. ${NEW_QUESTION_TEXT}`)).toBeTruthy();
    });

    // The first question is edited.
    fireEvent.press(screen.getByRole('button', { name: 'Editar pregunta 1' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Actualizar pregunta' })).toBeTruthy();
    });

    fireEvent.changeText(screen.getByLabelText('Pregunta'), 'Pregunta q1 editada');
    fireEvent.press(screen.getByRole('button', { name: 'Actualizar pregunta' }));

    await waitFor(() => {
      expect(screen.getByText('1. Pregunta q1 editada')).toBeTruthy();
    });

    // The second question is removed.
    fireEvent.press(screen.getAllByRole('button', { name: 'Eliminar' })[1]);

    await waitFor(() => {
      expect(screen.getByText('2 pregunta(s) · 1 eliminada(s)')).toBeTruthy();
    });

    fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(mockCreateQuestionMutateAsync).toHaveBeenCalledTimes(1);
    });

    expect(mockCreateQuestionMutateAsync).toHaveBeenCalledWith({
      question: NEW_QUESTION_TEXT,
      optionA: 'Buenos Aires',
      optionB: 'Córdoba',
      optionC: 'Rosario',
      optionD: 'Mendoza',
      answer: AnswerOption.A,
      quizId: 'quiz-1',
    });

    expect(mockUpdateQuestionMutateAsync).toHaveBeenCalledTimes(1);
    expect(mockUpdateQuestionMutateAsync).toHaveBeenCalledWith({
      id: 'q1',
      data: {
        question: 'Pregunta q1 editada',
        optionA: 'Madrid',
        optionB: 'Lisboa',
        optionC: 'París',
        optionD: 'Roma',
        answer: AnswerOption.A,
      },
    });

    expect(mockDeleteQuestionMutateAsync).toHaveBeenCalledTimes(1);
    expect(mockDeleteQuestionMutateAsync).toHaveBeenCalledWith('q2');

    await waitFor(() => {
      expect(mockRouterBack).toHaveBeenCalledTimes(1);
    });
  });

  it('offers the AI action without the emoji', async () => {
    renderEdit();

    await goToQuestionsStep();

    expect(screen.getByRole('button', { name: 'Generar con IA' })).toBeTruthy();

    const strings = collectStrings(screen.toJSON());
    const emoji = strings.filter((value) => EMOJI_PATTERN.test(value));

    expect(emoji).toEqual([]);
  });

  it('reads every color and type value from the design tokens', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'edit', '[id].tsx'),
      'utf8'
    );

    expect(source).not.toMatch(/constants\/theme/);
    expect(source).not.toMatch(/Colors\./);
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toMatch(/rgba?\(/);
    expect(source).not.toMatch(/shadow(Opacity|Radius|Color|Offset)/);
    expect(source).not.toMatch(/elevation/);
    expect(source).not.toMatch(/gradient/i);
    expect(source).not.toMatch(/textTransform/);
    expect(source).not.toMatch(/paddingTop:\s*60/);
    expect(source).not.toMatch(/fontSize:\s*28/);
    expect(source).not.toMatch(/fontWeight:\s*'bold'/);
  });
});
