import fs from 'fs';
import path from 'path';

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert, StyleSheet, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import CreateQuizScreen from '../create';
import { colors } from '@/constants/design-system';
import { AnswerOption, Difficulty } from '@/types';

/**
 * The authoring hooks are mocked so the suite drives the screen through its
 * public interface only: the hooks are the boundary the screen talks to.
 */
const mockRouterBack = jest.fn();
const mockRouterPush = jest.fn();
const mockCreateQuizMutate = jest.fn();
const mockCreateQuestionMutateAsync = jest.fn();

const mockState: {
  createQuizError: unknown;
  createQuestionError: unknown;
} = {
  createQuizError: null,
  createQuestionError: null,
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
  useCreateQuiz: () => ({
    mutate: mockCreateQuizMutate,
    isPending: false,
    error: mockState.createQuizError,
  }),
  useCreateQuestion: () => ({
    mutateAsync: mockCreateQuestionMutateAsync,
    isPending: false,
    error: mockState.createQuestionError,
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

/**
 * The vector icon font loads asynchronously and schedules a React state
 * update after the test ends. The icons are decorative here.
 */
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

const QUESTION_TEXT = '¿Cuál es la capital de España?';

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

function renderCreate() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <CreateQuizScreen />
    </SafeAreaProvider>
  );
}

async function goToQuestionsStep(name = 'Trivia de Ada') {
  fireEvent.changeText(screen.getByLabelText('Nombre del quiz'), name);
  fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));

  await waitFor(() => {
    expect(screen.getByText('Agregar Preguntas')).toBeTruthy();
  });
}

async function addQuestion(text = QUESTION_TEXT) {
  fireEvent.changeText(screen.getByLabelText('Pregunta'), text);
  fireEvent.changeText(screen.getByLabelText('Opción A'), 'Madrid');
  fireEvent.changeText(screen.getByLabelText('Opción B'), 'Lisboa');
  fireEvent.changeText(screen.getByLabelText('Opción C'), 'París');
  fireEvent.changeText(screen.getByLabelText('Opción D'), 'Roma');
  fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

  await waitFor(() => {
    expect(screen.getByText(`1. ${text}`)).toBeTruthy();
  });
}

beforeEach(() => {
  jest.clearAllMocks();

  mockState.createQuizError = null;
  mockState.createQuestionError = null;

  mockCreateQuizMutate.mockImplementation((data: any, options: any) => {
    if (mockState.createQuizError) {
      return;
    }

    options?.onSuccess?.({ id: 'quiz-new', ...data });
  });

  mockCreateQuestionMutateAsync.mockResolvedValue({ id: 'question-new' });
});

describe('CreateQuizScreen', () => {
  it('shows the compact header with the title and the basic information subtitle', () => {
    renderCreate();

    expect(screen.getByRole('header')).toHaveTextContent('Crear Quiz');
    expect(screen.getByText('Información básica')).toBeTruthy();
  });

  it('reserves the top safe area inset instead of hardcoding a top padding', () => {
    renderCreate();

    expect(styleOf(screen.getByTestId('create-header')).paddingTop).toBe(
      INSETS.top
    );
    expect(styleOf(screen.getByTestId('create-header')).paddingTop).not.toBe(60);
  });

  it('shows the name field with its label and its placeholder', () => {
    renderCreate();

    expect(screen.getByLabelText('Nombre del quiz')).toBeTruthy();
    expect(screen.getByPlaceholderText('Ej: Capitales del mundo')).toBeTruthy();
  });

  it('offers the three difficulty options', () => {
    renderCreate();

    expect(screen.getByRole('button', { name: 'Fácil' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Media' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Difícil' })).toBeTruthy();
  });

  it('announces the selected difficulty and marks it with the focused edge', () => {
    renderCreate();

    const facil = screen.getByRole('button', { name: 'Fácil' });
    const media = screen.getByRole('button', { name: 'Media' });

    expect(media.props.accessibilityState?.selected).toBe(true);
    expect(facil.props.accessibilityState?.selected).toBe(false);

    const selectedStyle = styleOf(media);

    expect(selectedStyle.borderColor).toBe(colors.borderStrong);
    expect(selectedStyle.backgroundColor).toBe(colors.surface);
    expect(selectedStyle.backgroundColor).not.toBe(colors.accent);
    expect(selectedStyle.backgroundColor).not.toBe(colors.primary);

    fireEvent.press(facil);

    expect(
      screen.getByRole('button', { name: 'Fácil' }).props.accessibilityState
        ?.selected
    ).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Media' }).props.accessibilityState
        ?.selected
    ).toBe(false);
  });

  it('writes the chosen difficulty out in text', () => {
    renderCreate();

    expect(screen.getByText('Dificultad: Media')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Fácil' }));

    expect(screen.getByText('Dificultad: Fácil')).toBeTruthy();
  });

  it('blocks the submit and shows the zod message for a too-short name', async () => {
    renderCreate();

    fireEvent.changeText(screen.getByLabelText('Nombre del quiz'), 'A');
    fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));

    await waitFor(() => {
      expect(
        screen.getByText('El nombre debe tener al menos 2 caracteres')
      ).toBeTruthy();
    });

    expect(mockCreateQuizMutate).not.toHaveBeenCalled();
  });

  it('creates the quiz with the name and the difficulty and moves to the questions step', async () => {
    renderCreate();

    fireEvent.changeText(screen.getByLabelText('Nombre del quiz'), 'Trivia de Ada');
    fireEvent.press(screen.getByRole('button', { name: 'Fácil' }));
    fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));

    await waitFor(() => {
      expect(mockCreateQuizMutate).toHaveBeenCalledTimes(1);
    });

    expect(mockCreateQuizMutate.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        name: 'Trivia de Ada',
        difficulty: Difficulty.EASY,
      })
    );

    await waitFor(() => {
      expect(screen.getByText('Agregar Preguntas')).toBeTruthy();
    });
    expect(screen.getByText('0 pregunta(s) agregada(s)')).toBeTruthy();
  });

  it('shows the API failure as a written message on the red zone surface', async () => {
    mockState.createQuizError = new Error('No se pudo crear el quiz');

    renderCreate();

    fireEvent.changeText(screen.getByLabelText('Nombre del quiz'), 'Trivia de Ada');
    fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));

    await waitFor(() => {
      expect(screen.getByText('No se pudo crear el quiz')).toBeTruthy();
    });

    const band = screen.getByTestId('create-api-error');

    expect(styleOf(band).backgroundColor).toBe(colors.dangerSurface);
    expect(textStyleOf(screen.getByText('No se pudo crear el quiz')).color).toBe(
      colors.danger
    );
  });

  it('lists the added question with its position and its text', async () => {
    renderCreate();

    await goToQuestionsStep();
    await addQuestion();

    expect(screen.getByText(`1. ${QUESTION_TEXT}`)).toBeTruthy();
  });

  it('removes the question with the Eliminar action', async () => {
    renderCreate();

    await goToQuestionsStep();
    await addQuestion();

    fireEvent.press(screen.getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => {
      expect(screen.queryByText(`1. ${QUESTION_TEXT}`)).toBeNull();
    });
  });

  it('keeps the save disabled while the quiz has no question', async () => {
    renderCreate();

    await goToQuestionsStep();

    expect(screen.getByRole('button', { name: 'Guardar quiz' })).toBeDisabled();
  });

  it('keeps the alert guard out of reach while the save is disabled', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    renderCreate();

    await goToQuestionsStep();

    fireEvent.press(screen.getByRole('button', { name: 'Guardar quiz' }));

    expect(alertSpy).not.toHaveBeenCalled();
    expect(mockCreateQuestionMutateAsync).not.toHaveBeenCalled();

    alertSpy.mockRestore();
  });

  it('reports a failed save through the error alert', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    mockCreateQuestionMutateAsync.mockRejectedValue(
      new Error('No se pudo guardar el quiz')
    );

    renderCreate();

    await goToQuestionsStep();
    await addQuestion();

    fireEvent.press(screen.getByRole('button', { name: 'Guardar quiz' }));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        'Error',
        'No se pudo guardar el quiz'
      );
    });

    expect(mockRouterBack).not.toHaveBeenCalled();

    alertSpy.mockRestore();
  });

  it('creates every question and goes back when the quiz is saved', async () => {
    renderCreate();

    await goToQuestionsStep();
    await addQuestion();

    fireEvent.press(screen.getByRole('button', { name: 'Guardar quiz' }));

    await waitFor(() => {
      expect(mockCreateQuestionMutateAsync).toHaveBeenCalledTimes(1);
    });

    expect(mockCreateQuestionMutateAsync).toHaveBeenCalledWith({
      question: QUESTION_TEXT,
      optionA: 'Madrid',
      optionB: 'Lisboa',
      optionC: 'París',
      optionD: 'Roma',
      answer: AnswerOption.A,
      quizId: 'quiz-new',
    });

    await waitFor(() => {
      expect(mockRouterBack).toHaveBeenCalledTimes(1);
    });
  });

  it('offers the AI action without the emoji', async () => {
    renderCreate();

    await goToQuestionsStep();

    expect(screen.getByRole('button', { name: 'Generar con IA' })).toBeTruthy();

    const strings = collectStrings(screen.toJSON());
    const emoji = strings.filter((value) => EMOJI_PATTERN.test(value));

    expect(emoji).toEqual([]);
  });

  it('reads every color and type value from the design tokens', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'create.tsx'),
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
