import fs from 'fs';
import path from 'path';

import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react-native';
import { act } from 'react';
import {
  Alert,
  StyleSheet,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  QuizAuthoringScreen,
  type QuizAuthoringMode,
} from '../quiz-authoring-screen';
import { AppButton } from '../ui/app-button';
import type { CreateQuestionFormData } from '@/schemas/quiz';
import { AnswerOption, Difficulty, type Question, type Quiz } from '@/types';
import { colors, spacing } from '@/constants/design-system';

/**
 * The screen is driven through its public interface only: its props and the
 * controls it renders. The hooks are the boundary the screen talks to, the
 * router is the boundary it navigates through and the bottom sheet is
 * replaced by a surface that only renders its body once it was presented,
 * so "the sheet is open" is observable.
 */
const mockRouterBack = jest.fn();
const mockCreateQuestionMutateAsync = jest.fn();
const mockUpdateQuestionMutateAsync = jest.fn();
const mockDeleteQuestionMutateAsync = jest.fn();

const mockState: {
  quiz: Quiz | undefined;
  isLoading: boolean;
  createError: unknown;
  updateError: unknown;
  deleteError: unknown;
} = {
  quiz: undefined,
  isLoading: false,
  createError: null,
  updateError: null,
  deleteError: null,
};

let mockGeneratedQuestions: CreateQuestionFormData[] = [];

// The factory resolves the mocks lazily: the hoisted factory runs before the
// module-level bindings are assigned.
jest.mock('expo-router', () => ({
  router: {
    back: (...args: unknown[]) => mockRouterBack(...args),
  },
  useRouter: () => ({
    back: (...args: unknown[]) => mockRouterBack(...args),
  }),
}));

jest.mock('@/hooks/use-quiz', () => ({
  useQuiz: () => ({
    data: mockState.quiz,
    isLoading: mockState.isLoading,
  }),
  useCreateQuestion: () => ({
    mutateAsync: mockCreateQuestionMutateAsync,
    isPending: false,
    error: mockState.createError,
  }),
  useUpdateQuestion: () => ({
    mutateAsync: mockUpdateQuestionMutateAsync,
    isPending: false,
    error: mockState.updateError,
  }),
  useDeleteQuestion: () => ({
    mutateAsync: mockDeleteQuestionMutateAsync,
    isPending: false,
    error: mockState.deleteError,
  }),
}));

/**
 * The AI sheet is a collaborator with its own suite: here it only has to
 * answer with the questions it generated.
 */
jest.mock('@/hooks/use-ai', () => {
  const React = jest.requireActual<typeof import('react')>('react');

  return {
    useGenerateQuestions: () => {
      const [isPending, setIsPending] = React.useState(false);
      const [error, setError] = React.useState<unknown>(null);

      const mutate = React.useCallback((_vars: unknown, options: any) => {
        setError(null);
        setIsPending(false);
        options?.onSuccess?.(mockGeneratedQuestions);
      }, []);

      const reset = React.useCallback(() => {
        setIsPending(false);
        setError(null);
      }, []);

      return { mutate, reset, isPending, error };
    },
  };
});

/**
 * The bottom sheet renders its body only once it was presented, so the tree
 * tells which sheet is open.
 */
jest.mock('@gorhom/bottom-sheet', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View, TextInput: RNTextInput } = jest.requireActual<
    typeof import('react-native')
  >('react-native');

  const BottomSheetModal = React.forwardRef(function BottomSheetModal(
    props: any,
    ref: any
  ) {
    const [presented, setPresented] = React.useState(false);

    const handle = React.useMemo(
      () => ({
        present: jest.fn(() => setPresented(true)),
        dismiss: jest.fn(() => setPresented(false)),
        snapToIndex: jest.fn(),
      }),
      []
    );

    React.useImperativeHandle(ref, () => handle, [handle]);

    if (!presented) {
      return null;
    }

    return React.createElement(
      View,
      { testID: 'sheet', style: props.backgroundStyle },
      props.children
    );
  });

  const BottomSheetView = (props: any) =>
    React.createElement(View, { style: props.style }, props.children);

  const BottomSheetBackdrop = () => null;

  const BottomSheetTextInput = React.forwardRef(function BottomSheetTextInput(
    props: any,
    ref: any
  ) {
    return React.createElement(RNTextInput, { ...props, ref });
  });

  return {
    BottomSheetModal,
    BottomSheetView,
    BottomSheetBackdrop,
    BottomSheetTextInput,
    useBottomSheetInternal: (unsafe?: boolean) =>
      unsafe === true ? { animatedKeyboardState: {} } : null,
  };
});

/**
 * The vector icon font loads asynchronously and schedules a React state
 * update after the test ends. The icons are decorative here.
 */
jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

jest.mock('react-native-gesture-handler', () => ({
  ScrollView: jest.requireActual<typeof import('react-native')>(
    'react-native'
  ).ScrollView,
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

const NEW_QUESTION_TEXT = '¿Cuál es la capital de Argentina?';

const EMOJI_PATTERN =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/u;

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

function makeFormQuestion(
  overrides: Partial<CreateQuestionFormData> = {}
): CreateQuestionFormData {
  return {
    question: '¿Cuál es la capital de España?',
    optionA: 'Madrid',
    optionB: 'Lisboa',
    optionC: 'París',
    optionD: 'Roma',
    answer: AnswerOption.A,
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

function collectStyles(node: unknown, found: ViewStyle[] = []): ViewStyle[] {
  if (node === null || node === undefined || typeof node === 'string') {
    return found;
  }

  if (Array.isArray(node)) {
    node.forEach((child) => collectStyles(child, found));
    return found;
  }

  const record = node as {
    children?: unknown;
    props?: { style?: unknown };
  };

  if (record.props?.style) {
    const flat = StyleSheet.flatten(
      record.props.style as StyleProp<ViewStyle>
    ) as ViewStyle | undefined;
    if (flat) {
      found.push(flat);
    }
  }

  if (record.children) {
    collectStyles(record.children, found);
  }

  return found;
}

function renderScreen(mode: QuizAuthoringMode) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QuizAuthoringScreen quizId="quiz-1" mode={mode} />
    </SafeAreaProvider>
  );
}

function questionSheet() {
  return screen.getByTestId('question-form-sheet-content');
}

function fillQuestionForm(question: string) {
  fireEvent.changeText(screen.getByLabelText('Pregunta'), question);
  fireEvent.changeText(screen.getByLabelText('Opción A'), 'Buenos Aires');
  fireEvent.changeText(screen.getByLabelText('Opción B'), 'Córdoba');
  fireEvent.changeText(screen.getByLabelText('Opción C'), 'Rosario');
  fireEvent.changeText(screen.getByLabelText('Opción D'), 'Mendoza');
}

/**
 * The save action is disabled while the quiz has no question, so a press on
 * it never reaches its handler. The guard is exercised through the action
 * the screen renders.
 */
function pressSaveAction(label: string) {
  const action = screen
    .UNSAFE_getAllByType(AppButton)
    .find((button) => button.props.label === label);

  if (!action) {
    throw new Error(`The screen does not render the action "${label}"`);
  }

  fireEvent.press(action);
}

beforeEach(() => {
  jest.clearAllMocks();

  mockState.quiz = makeQuiz();
  mockState.isLoading = false;
  mockState.createError = null;
  mockState.updateError = null;
  mockState.deleteError = null;

  mockGeneratedQuestions = [];

  mockCreateQuestionMutateAsync.mockResolvedValue({ id: 'question-new' });
  mockUpdateQuestionMutateAsync.mockResolvedValue({ id: 'q1' });
  mockDeleteQuestionMutateAsync.mockResolvedValue({});
});

describe('QuizAuthoringScreen', () => {
  describe('the loading and the missing quiz', () => {
    it('shows a busy indicator while the quiz is loading', () => {
      mockState.quiz = undefined;
      mockState.isLoading = true;

      renderScreen('edit');

      expect(screen.getByTestId('quiz-authoring-loading')).toBeTruthy();
      expect(screen.getByLabelText('Cargando')).toBeTruthy();
    });

    it('reports a quiz that does not exist', () => {
      mockState.quiz = undefined;
      mockState.isLoading = false;

      renderScreen('edit');

      expect(screen.getByTestId('quiz-authoring-not-found')).toBeTruthy();
      expect(screen.getByText('Quiz no encontrado')).toBeTruthy();
    });
  });

  describe('the header', () => {
    it('names the create screen and counts the added questions', () => {
      renderScreen('create');

      expect(screen.getByRole('header')).toHaveTextContent('Agregar Preguntas');
      expect(screen.getByText('0 pregunta(s) agregada(s)')).toBeTruthy();
    });

    it('names the edit screen and counts the questions and the removed ones', () => {
      renderScreen('edit');

      expect(screen.getByRole('header')).toHaveTextContent('Editar Preguntas');
      expect(screen.getByText('2 pregunta(s) · 0 eliminada(s)')).toBeTruthy();
    });

    it('reserves the platform top inset instead of hardcoding a padding', () => {
      renderScreen('create');

      expect(styleOf(screen.getByTestId('quiz-authoring-header')).paddingTop).toBe(
        INSETS.top
      );
    });

    it('reserves the platform bottom inset instead of hardcoding a padding', () => {
      renderScreen('create');

      const scroll = screen.getByTestId('quiz-authoring-scroll');
      const content = StyleSheet.flatten(
        scroll.props.contentContainerStyle as StyleProp<ViewStyle>
      ) as ViewStyle;

      expect(content.paddingBottom).toBe(INSETS.bottom + spacing.xxl);
    });
  });

  describe('the list of questions', () => {
    it('lists the questions with their position, their text and the remove action', () => {
      renderScreen('edit');

      expect(screen.getByText('1. Pregunta q1')).toBeTruthy();
      expect(screen.getByText('2. Pregunta q2')).toBeTruthy();
      expect(screen.getAllByRole('button', { name: 'Eliminar' })).toHaveLength(2);
    });

    it('separates the rows with a hairline', () => {
      renderScreen('edit');

      const first = screen.getByTestId('quiz-authoring-question-1');
      const last = screen.getByTestId('quiz-authoring-question-2');

      expect(styleOf(first).borderBottomWidth).toBe(1);
      expect(styleOf(first).borderBottomColor).toBe(colors.border);
      expect(styleOf(last).borderBottomWidth).toBeUndefined();
    });

    it('offers the edit hint in the edit mode', () => {
      renderScreen('edit');

      expect(screen.getAllByText('Toca para editar')).toHaveLength(2);
    });

    it('keeps the edit hint out of the create mode', () => {
      mockState.quiz = makeQuiz({ questions: [] });

      renderScreen('create');

      expect(screen.queryByText('Toca para editar')).toBeNull();
    });

    it('removes a question with the Eliminar action and counts it', () => {
      renderScreen('edit');

      fireEvent.press(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

      expect(screen.queryByText('1. Pregunta q1')).toBeNull();
      expect(screen.getByText('1. Pregunta q2')).toBeTruthy();
      expect(screen.getByText('1 pregunta(s) · 1 eliminada(s)')).toBeTruthy();
    });
  });

  describe('the two sheets', () => {
    it('does not mount the manual form in the screen body', () => {
      renderScreen('create');

      expect(screen.queryByLabelText('Pregunta')).toBeNull();
    });

    it('opens the question sheet with the add action', () => {
      renderScreen('create');

      fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

      expect(questionSheet()).toBeTruthy();
      expect(
        within(screen.getByTestId('question-form-sheet-header')).getByText(
          'Agregar pregunta'
        )
      ).toBeTruthy();
    });

    it('opens the AI sheet with the AI action', () => {
      renderScreen('create');

      fireEvent.press(screen.getByRole('button', { name: 'Generar con IA' }));

      expect(screen.getByLabelText('Descripción')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Generar' })).toBeTruthy();
    });

    it('never opens the two sheets at the same time', () => {
      renderScreen('create');

      fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

      expect(questionSheet()).toBeTruthy();

      fireEvent.press(screen.getByRole('button', { name: 'Generar con IA' }));

      expect(screen.queryByTestId('question-form-sheet-content')).toBeNull();
      expect(screen.getByLabelText('Descripción')).toBeTruthy();
    });
  });

  describe('adding a question', () => {
    it('appends the question written in the sheet', async () => {
      renderScreen('create');

      fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

      fillQuestionForm(NEW_QUESTION_TEXT);

      fireEvent.press(
        within(questionSheet()).getByRole('button', { name: 'Agregar pregunta' })
      );

      await waitFor(() => {
        expect(screen.getByText(`1. ${NEW_QUESTION_TEXT}`)).toBeTruthy();
      });

      expect(screen.getByText('1 pregunta(s) agregada(s)')).toBeTruthy();
    });

    it('appends the questions the AI sheet generated', () => {
      mockGeneratedQuestions = [
        makeFormQuestion({ question: 'Pregunta generada 1' }),
        makeFormQuestion({ question: 'Pregunta generada 2' }),
      ];

      renderScreen('create');

      fireEvent.press(screen.getByRole('button', { name: 'Generar con IA' }));
      fireEvent.changeText(screen.getByLabelText('Descripción'), 'Historia');
      fireEvent.press(screen.getByRole('button', { name: 'Generar' }));

      fireEvent.press(
        screen.getByRole('button', { name: 'Agregar 2 pregunta(s)' })
      );

      expect(screen.getByText('1. Pregunta generada 1')).toBeTruthy();
      expect(screen.getByText('2. Pregunta generada 2')).toBeTruthy();
      expect(screen.getByText('2 pregunta(s) agregada(s)')).toBeTruthy();
    });
  });

  describe('editing a question', () => {
    it('opens the question sheet prefilled with the question of the row', () => {
      renderScreen('edit');

      fireEvent.press(screen.getByRole('button', { name: 'Editar pregunta 1' }));

      expect(screen.getByLabelText('Pregunta').props.value).toBe('Pregunta q1');
      expect(
        within(questionSheet()).getByRole('button', {
          name: 'Actualizar pregunta',
        })
      ).toBeTruthy();
    });

    it('replaces the row in place when the question is edited', async () => {
      renderScreen('edit');

      fireEvent.press(screen.getByRole('button', { name: 'Editar pregunta 1' }));

      fireEvent.changeText(screen.getByLabelText('Pregunta'), 'Pregunta q1 editada');

      fireEvent.press(
        within(questionSheet()).getByRole('button', {
          name: 'Actualizar pregunta',
        })
      );

      await waitFor(() => {
        expect(screen.getByText('1. Pregunta q1 editada')).toBeTruthy();
      });

      expect(screen.getByText('2. Pregunta q2')).toBeTruthy();
    });

    it('marks the row being edited in writing', () => {
      renderScreen('edit');

      fireEvent.press(screen.getByRole('button', { name: 'Editar pregunta 1' }));

      expect(screen.getByText('Editando')).toBeTruthy();
    });

    it('abandons the edit when the sheet is dismissed and leaves the row untouched', () => {
      renderScreen('edit');

      fireEvent.press(screen.getByRole('button', { name: 'Editar pregunta 1' }));

      fireEvent.changeText(screen.getByLabelText('Pregunta'), 'Pregunta q1 editada');

      fireEvent.press(screen.getByRole('button', { name: 'Cerrar' }));

      expect(screen.queryByText('Editando')).toBeNull();
      expect(screen.getByText('1. Pregunta q1')).toBeTruthy();
      expect(screen.queryByText('1. Pregunta q1 editada')).toBeNull();
    });

    it('keeps the cancel edition control out of the screen body', () => {
      renderScreen('edit');

      fireEvent.press(screen.getByRole('button', { name: 'Editar pregunta 1' }));

      expect(
        screen.queryByRole('button', { name: 'Cancelar edición' })
      ).toBeNull();
    });
  });

  describe('the save action', () => {
    it('keeps the save disabled while the quiz has no question', () => {
      mockState.quiz = makeQuiz({ questions: [] });

      renderScreen('edit');

      expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeDisabled();
    });

    it('keeps the save disabled while every question was removed', () => {
      renderScreen('edit');

      fireEvent.press(screen.getAllByRole('button', { name: 'Eliminar' })[0]);
      fireEvent.press(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

      expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeDisabled();
    });

    it('raises the create guard when the save runs without a question', () => {
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

      renderScreen('create');

      pressSaveAction('Guardar quiz');

      expect(alertSpy).toHaveBeenCalledWith(
        'Error',
        'Agregá al menos una pregunta'
      );
      expect(mockCreateQuestionMutateAsync).not.toHaveBeenCalled();
      expect(mockRouterBack).not.toHaveBeenCalled();

      alertSpy.mockRestore();
    });

    it('raises the edit guard when the save runs without a question', () => {
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

      renderScreen('edit');

      fireEvent.press(screen.getAllByRole('button', { name: 'Eliminar' })[0]);
      fireEvent.press(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

      pressSaveAction('Guardar cambios');

      expect(alertSpy).toHaveBeenCalledWith(
        'Error',
        'El quiz debe tener al menos una pregunta'
      );
      expect(mockUpdateQuestionMutateAsync).not.toHaveBeenCalled();
      expect(mockRouterBack).not.toHaveBeenCalled();

      alertSpy.mockRestore();
    });

    it('creates every question it holds and goes back', async () => {
      renderScreen('create');

      fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

      fillQuestionForm(NEW_QUESTION_TEXT);

      fireEvent.press(
        within(questionSheet()).getByRole('button', { name: 'Agregar pregunta' })
      );

      await waitFor(() => {
        expect(screen.getByText(`1. ${NEW_QUESTION_TEXT}`)).toBeTruthy();
      });

      fireEvent.press(screen.getByRole('button', { name: 'Guardar quiz' }));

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

      expect(mockUpdateQuestionMutateAsync).not.toHaveBeenCalled();
      expect(mockDeleteQuestionMutateAsync).not.toHaveBeenCalled();

      await waitFor(() => {
        expect(mockRouterBack).toHaveBeenCalledTimes(1);
      });

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: 'Guardar quiz' }).props
            .accessibilityState?.busy
        ).toBe(false);
      });
    });

    it('creates the new questions, updates the edited ones, deletes the removed ones and goes back', async () => {
      renderScreen('edit');

      // A new question, added through the question sheet.
      fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

      fillQuestionForm(NEW_QUESTION_TEXT);

      fireEvent.press(
        within(questionSheet()).getByRole('button', { name: 'Agregar pregunta' })
      );

      await waitFor(() => {
        expect(screen.getByText(`3. ${NEW_QUESTION_TEXT}`)).toBeTruthy();
      });

      // The first question is edited.
      fireEvent.press(screen.getByRole('button', { name: 'Editar pregunta 1' }));

      fireEvent.changeText(screen.getByLabelText('Pregunta'), 'Pregunta q1 editada');

      fireEvent.press(
        within(questionSheet()).getByRole('button', {
          name: 'Actualizar pregunta',
        })
      );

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

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: 'Guardar cambios' }).props
            .accessibilityState?.busy
        ).toBe(false);
      });
    });

    it('reports a failed save through the error alert', async () => {
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

      mockCreateQuestionMutateAsync.mockRejectedValue(
        new Error('No se pudo guardar el quiz')
      );

      renderScreen('create');

      fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

      fillQuestionForm(NEW_QUESTION_TEXT);

      fireEvent.press(
        within(questionSheet()).getByRole('button', { name: 'Agregar pregunta' })
      );

      await waitFor(() => {
        expect(screen.getByText(`1. ${NEW_QUESTION_TEXT}`)).toBeTruthy();
      });

      fireEvent.press(screen.getByRole('button', { name: 'Guardar quiz' }));

      await waitFor(() => {
        expect(alertSpy).toHaveBeenCalledWith(
          'Error',
          'No se pudo guardar el quiz'
        );
      });

      expect(mockRouterBack).not.toHaveBeenCalled();

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: 'Guardar quiz' }).props
            .accessibilityState?.busy
        ).toBe(false);
      });

      alertSpy.mockRestore();
    });

    it('shows the busy state of the save while it runs', async () => {
      let release: (() => void) | undefined;
      mockCreateQuestionMutateAsync.mockImplementation(
        () =>
          new Promise((resolve) => {
            release = () => resolve({ id: 'question-new' });
          })
      );

      renderScreen('create');

      fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

      fillQuestionForm(NEW_QUESTION_TEXT);

      fireEvent.press(
        within(questionSheet()).getByRole('button', { name: 'Agregar pregunta' })
      );

      await waitFor(() => {
        expect(screen.getByText(`1. ${NEW_QUESTION_TEXT}`)).toBeTruthy();
      });

      fireEvent.press(screen.getByRole('button', { name: 'Guardar quiz' }));

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: 'Guardar quiz' }).props
            .accessibilityState?.busy
        ).toBe(true);
      });

      await act(async () => {
        release?.();
      });

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: 'Guardar quiz' }).props
            .accessibilityState?.busy
        ).toBe(false);
      });
    });
  });

  describe('the API failure', () => {
    it('writes the failure of the question mutations with the shared note', () => {
      mockState.createError = new Error('No se pudo guardar la pregunta');

      renderScreen('create');

      const note = screen.getByTestId('quiz-authoring-api-error');

      expect(within(note).getByText('No se pudo guardar la pregunta')).toBeTruthy();
      expect(styleOf(note).backgroundColor).toBe(colors.dangerSurface);
      expect(
        textStyleOf(screen.getByText('No se pudo guardar la pregunta')).color
      ).toBe(colors.danger);
    });
  });

  describe('the design rules', () => {
    it('gives every control an accessible name, a role and a touch target of at least 44pt', () => {
      renderScreen('edit');

      for (const control of [
        screen.getByRole('button', { name: 'Editar pregunta 1' }),
        screen.getAllByRole('button', { name: 'Eliminar' })[0],
        screen.getByRole('button', { name: 'Generar con IA' }),
        screen.getByRole('button', { name: 'Agregar pregunta' }),
        screen.getByRole('button', { name: 'Guardar cambios' }),
      ]) {
        expect(control.props.accessibilityRole).toBe('button');
        const style = styleOf(control);
        const target = style.minHeight ?? style.height ?? 0;
        expect(target).toBeGreaterThanOrEqual(44);
      }
    });

    it('carries no emoji and no accent', () => {
      renderScreen('edit');

      const strings = collectStrings(screen.toJSON());
      const emoji = strings.filter((value) => EMOJI_PATTERN.test(value));
      expect(emoji).toEqual([]);

      const styles = collectStyles(screen.toJSON());
      const forbidden = [
        colors.accent,
        colors.accentPressed,
        colors.accentSurface,
      ];

      const offenders = styles.filter((style) =>
        forbidden.includes(style.backgroundColor as never)
      );
      expect(offenders).toEqual([]);
    });

    it('reads every color and type value from the design tokens', () => {
      const source = fs.readFileSync(
        path.join(__dirname, '..', 'quiz-authoring-screen.tsx'),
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
    });
  });
});
