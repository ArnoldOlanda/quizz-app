import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import {
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { QuizDetailsSheet } from '../quiz-details-sheet';
import { useQuizSheetStore } from '@/stores/quiz-sheet.store';
import { Difficulty, type Quiz } from '@/types';
import { spacing } from '@/constants/design-system';

/**
 * The sheet is driven through its public interface only: the store opens it,
 * the hooks and the router are the boundaries it talks to, and the bottom
 * sheet is replaced by a surface that keeps the sheet mechanics observable.
 */

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: (...args: unknown[]) => mockPush(...args),
  }),
}));

const mockCreateMutate = jest.fn();
const mockUpdateMutate = jest.fn();

const mockState: {
  quiz: Quiz | null;
  createError: unknown;
  updateError: unknown;
} = {
  quiz: null,
  createError: null,
  updateError: null,
};

jest.mock('@/hooks/use-quiz', () => ({
  useCreateQuiz: () => ({
    mutate: (...args: unknown[]) => mockCreateMutate(...args),
    isPending: false,
    error: mockState.createError,
  }),
  useUpdateQuiz: () => ({
    mutate: (...args: unknown[]) => mockUpdateMutate(...args),
    isPending: false,
    error: mockState.updateError,
  }),
  useQuiz: () => ({
    data: mockState.quiz,
    isLoading: false,
  }),
}));

/**
 * The bottom sheet is replaced by a surface that renders its children and
 * exposes the same imperative handle, so the sheet mechanics stay
 * observable.
 */
const mockSheetHandles: { present: jest.Mock; dismiss: jest.Mock }[] = [];
const mockSheetProps: Record<string, unknown>[] = [];

jest.mock('@gorhom/bottom-sheet', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View, Pressable, TextInput: RNTextInput } = jest.requireActual<
    typeof import('react-native')
  >('react-native');

  const BottomSheetModal = React.forwardRef(function BottomSheetModal(
    props: any,
    ref: any
  ) {
    const handle = React.useMemo(
      () => ({
        present: jest.fn(),
        dismiss: jest.fn(),
        snapToIndex: jest.fn(),
      }),
      []
    );

    React.useImperativeHandle(ref, () => handle, [handle]);

    mockSheetHandles.push(handle);
    mockSheetProps.push(props);

    const backdrop = props.backdropComponent
      ? React.createElement(props.backdropComponent, {
          animatedIndex: 1,
          animatedPosition: 0,
          onPress: () => {
            handle.dismiss();
            props.onDismiss?.();
          },
        })
      : null;

    return React.createElement(
      View,
      { testID: 'sheet', style: props.backgroundStyle },
      backdrop,
      props.children
    );
  });

  const BottomSheetView = (props: any) =>
    React.createElement(
      View,
      { style: props.style, testID: props.testID },
      props.children
    );

  const BottomSheetBackdrop = (props: any) =>
    React.createElement(Pressable, {
      testID: 'backdrop',
      onPress: () => props.onPress?.(),
    });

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

const NAME_PLACEHOLDER = 'Ej: Capitales del mundo';
const NAME_ERROR = 'El nombre debe tener al menos 2 caracteres';

function makeQuiz(overrides: Partial<Quiz> = {}): Quiz {
  return {
    id: 'quiz-1',
    name: 'Historia de Roma',
    difficulty: Difficulty.HARD,
    category: null,
    user: null,
    questions: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function styleOf(element: ReactTestInstance): ViewStyle {
  return (StyleSheet.flatten(element.props.style as StyleProp<ViewStyle>) ??
    {}) as ViewStyle;
}

function renderSheet() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QuizDetailsSheet />
    </SafeAreaProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockSheetHandles.length = 0;
  mockSheetProps.length = 0;

  mockState.quiz = null;
  mockState.createError = null;
  mockState.updateError = null;

  useQuizSheetStore.setState({ mode: null, quizId: null });

  // The mutations answer like the API does: a failure leaves the sheet
  // alone, a success hands back the saved quiz.
  mockCreateMutate.mockImplementation((_data: unknown, options: any) => {
    if (mockState.createError) {
      return;
    }
    options?.onSuccess?.({ id: 'quiz-new' });
  });

  mockUpdateMutate.mockImplementation((_data: unknown, options: any) => {
    if (mockState.updateError) {
      return;
    }
    options?.onSuccess?.({ id: 'quiz-1' });
  });
});

describe('QuizDetailsSheet', () => {
  describe('create mode', () => {
    beforeEach(() => {
      useQuizSheetStore.getState().openCreate();
    });

    it('presents itself and renders the name field, the difficulty control and the create action', () => {
      renderSheet();

      expect(mockSheetHandles[mockSheetHandles.length - 1].present).toHaveBeenCalled();

      expect(screen.getByLabelText('Nombre del quiz')).toBeTruthy();
      expect(screen.getByPlaceholderText(NAME_PLACEHOLDER)).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Fácil' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Media' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Difícil' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Crear quiz' })).toBeTruthy();
      expect(screen.getByText('Nuevo quiz')).toBeTruthy();
    });

    it('starts with an empty name and the medium difficulty', () => {
      renderSheet();

      expect(screen.getByLabelText('Nombre del quiz').props.value).toBe('');
      expect(
        screen.getByRole('button', { name: 'Media' }).props.accessibilityState
          ?.selected
      ).toBe(true);
      expect(screen.getByText('Dificultad: Media')).toBeTruthy();
    });

    it('does not create the quiz and writes the schema message for an empty name', async () => {
      renderSheet();

      fireEvent.press(screen.getByRole('button', { name: 'Crear quiz' }));

      await waitFor(() => {
        expect(screen.getByText(NAME_ERROR)).toBeTruthy();
      });

      expect(mockCreateMutate).not.toHaveBeenCalled();
      expect(mockUpdateMutate).not.toHaveBeenCalled();
    });

    it('creates the quiz with the name and the difficulty and opens the create route with the new id', async () => {
      renderSheet();

      fireEvent.changeText(
        screen.getByLabelText('Nombre del quiz'),
        'Trivia de Ada'
      );
      fireEvent.press(screen.getByRole('button', { name: 'Fácil' }));
      fireEvent.press(screen.getByRole('button', { name: 'Crear quiz' }));

      await waitFor(() => {
        expect(mockCreateMutate).toHaveBeenCalledTimes(1);
      });

      expect(mockCreateMutate.mock.calls[0][0]).toEqual({
        name: 'Trivia de Ada',
        difficulty: Difficulty.EASY,
        categoryId: null,
      });

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledTimes(1);
      });

      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/(app)/quiz/create',
        params: { quizId: 'quiz-new' },
      });

      // The sheet closes itself after a successful creation.
      expect(useQuizSheetStore.getState().mode).toBeNull();
    });

    it('writes the API failure and keeps the sheet open with the written values', async () => {
      mockState.createError = new Error('No se pudo crear el quiz');

      renderSheet();

      fireEvent.changeText(
        screen.getByLabelText('Nombre del quiz'),
        'Trivia de Ada'
      );
      fireEvent.press(screen.getByRole('button', { name: 'Crear quiz' }));

      await waitFor(() => {
        expect(screen.getByText('No se pudo crear el quiz')).toBeTruthy();
      });

      expect(screen.getByLabelText('Nombre del quiz').props.value).toBe(
        'Trivia de Ada'
      );
      expect(useQuizSheetStore.getState().mode).toBe('create');
      expect(mockPush).not.toHaveBeenCalled();
    });

    it('closes from the header control without creating anything', () => {
      renderSheet();

      fireEvent.press(screen.getByRole('button', { name: 'Cerrar' }));

      expect(useQuizSheetStore.getState().mode).toBeNull();
      expect(mockCreateMutate).not.toHaveBeenCalled();
      expect(mockUpdateMutate).not.toHaveBeenCalled();
    });

    it('closes from the backdrop press without creating anything', () => {
      renderSheet();

      fireEvent.press(screen.getByTestId('backdrop'));

      expect(useQuizSheetStore.getState().mode).toBeNull();
      expect(mockCreateMutate).not.toHaveBeenCalled();
      expect(mockUpdateMutate).not.toHaveBeenCalled();
    });
  });

  describe('edit mode', () => {
    beforeEach(() => {
      mockState.quiz = makeQuiz();
      useQuizSheetStore.getState().openEdit('quiz-1');
    });

    it('prefills the name and the difficulty from the loaded quiz', async () => {
      renderSheet();

      await waitFor(() => {
        expect(screen.getByLabelText('Nombre del quiz').props.value).toBe(
          'Historia de Roma'
        );
      });

      expect(
        screen.getByRole('button', { name: 'Difícil' }).props.accessibilityState
          ?.selected
      ).toBe(true);
      expect(screen.getByText('Dificultad: Difícil')).toBeTruthy();
      expect(screen.getByText('Editar quiz')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeTruthy();
    });

    it('updates the quiz with its id and opens the edit route', async () => {
      renderSheet();

      await waitFor(() => {
        expect(screen.getByLabelText('Nombre del quiz').props.value).toBe(
          'Historia de Roma'
        );
      });

      fireEvent.changeText(
        screen.getByLabelText('Nombre del quiz'),
        'Historia de Grecia'
      );
      fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));

      await waitFor(() => {
        expect(mockUpdateMutate).toHaveBeenCalledTimes(1);
      });

      expect(mockUpdateMutate.mock.calls[0][0]).toEqual({
        id: 'quiz-1',
        data: {
          name: 'Historia de Grecia',
          difficulty: Difficulty.HARD,
          categoryId: null,
        },
      });

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledTimes(1);
      });

      expect(mockPush).toHaveBeenCalledWith('/(app)/quiz/edit/quiz-1');
      expect(useQuizSheetStore.getState().mode).toBeNull();
    });

    it('does not create a quiz from the edit mode', async () => {
      renderSheet();

      await waitFor(() => {
        expect(screen.getByLabelText('Nombre del quiz').props.value).toBe(
          'Historia de Roma'
        );
      });

      fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));

      await waitFor(() => {
        expect(mockUpdateMutate).toHaveBeenCalledTimes(1);
      });

      expect(mockCreateMutate).not.toHaveBeenCalled();
    });
  });

  it('dismisses itself when the store closes the sheet', () => {
    useQuizSheetStore.getState().openCreate();

    renderSheet();

    const handle = mockSheetHandles[mockSheetHandles.length - 1];
    expect(handle.present).toHaveBeenCalled();

    act(() => {
      useQuizSheetStore.getState().close();
    });

    expect(handle.dismiss).toHaveBeenCalled();
  });

  it('gives every control an accessible name and a role and a touch target of at least 44pt', () => {
    useQuizSheetStore.getState().openCreate();

    renderSheet();

    const name = screen.getByLabelText('Nombre del quiz');
    expect(name).toBeTruthy();

    for (const control of [
      screen.getByRole('button', { name: 'Fácil' }),
      screen.getByRole('button', { name: 'Media' }),
      screen.getByRole('button', { name: 'Difícil' }),
      screen.getByRole('button', { name: 'Crear quiz' }),
      screen.getByRole('button', { name: 'Cerrar' }),
    ]) {
      expect(control.props.accessibilityRole).toBe('button');
      const style = styleOf(control);
      const target = style.minHeight ?? style.height ?? 0;
      expect(target).toBeGreaterThanOrEqual(44);
    }
  });

  it('reserves the platform bottom inset for the action instead of a hardcoded padding', () => {
    useQuizSheetStore.getState().openCreate();

    renderSheet();

    const footer = styleOf(screen.getByTestId('quiz-details-action'));

    expect(footer.paddingBottom).toBe(INSETS.bottom + spacing.lg);
  });

  it('keeps the action inside the frame of the sheet', () => {
    useQuizSheetStore.getState().openCreate();

    renderSheet();

    // A stretched content grows past the frame of the sheet and the action
    // falls out of it, so the content hugs its own height.
    const content = styleOf(screen.getByTestId('quiz-details-content'));

    expect(content.height).toBeUndefined();
    expect(content.flexGrow).toBeUndefined();
  });

  it('declares how the keyboard moves the sheet', () => {
    renderSheet();

    // The sheet is short: it moves up with the keyboard, whole.
    expect(
      screen.UNSAFE_getByType(BottomSheetModal).props.keyboardBehavior
    ).toBe('interactive');
  });

  it('keeps the sheet mechanics of the details sheet', () => {
    useQuizSheetStore.getState().openCreate();

    renderSheet();

    const props = mockSheetProps[mockSheetProps.length - 1];

    // The sheet hugs its content, so the detent is the proportion it opens
    // at, and its content can be dragged: it carries no scrollable.
    expect(props.snapPoints).toEqual(['40%']);
    expect(props.enableContentPanningGesture).toBe(true);
    expect(props.keyboardBehavior).toBe('interactive');
  });
});
