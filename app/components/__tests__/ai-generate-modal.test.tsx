import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';

import { AiGenerateModal } from '../ai-generate-modal';
import { colors, radii } from '@/constants/design-system';
import type { CreateQuestionFormData } from '@/schemas/quiz';
import { AnswerOption } from '@/types';

/**
 * The generation hook is mocked so the suite drives the modal through its
 * public interface only: the hook is the boundary the component talks to.
 */
const mockMutateSpy = jest.fn();
let mockGenerateMode: 'success' | 'fail' | 'fail-string' | 'pending' = 'success';
let mockQuestions: CreateQuestionFormData[] = [];

jest.mock('@/hooks/use-ai', () => {
  const React = jest.requireActual<typeof import('react')>('react');

  return {
    useGenerateQuestions: () => {
      const [isPending, setIsPending] = React.useState(false);
      const [error, setError] = React.useState<unknown>(null);

      const mutate = React.useCallback((vars: unknown, options: any) => {
        mockMutateSpy(vars);
        setError(null);

        if (mockGenerateMode === 'pending') {
          setIsPending(true);
          return;
        }

        setIsPending(false);

        if (mockGenerateMode === 'fail') {
          setError(new Error('Error al generar preguntas'));
          options?.onError?.();
          return;
        }

        if (mockGenerateMode === 'fail-string') {
          setError('Error al generar preguntas');
          options?.onError?.();
          return;
        }

        options?.onSuccess?.(mockQuestions);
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
 * The bottom sheet is replaced by a pass-through that renders its children
 * and exposes the same imperative handle, so the modal renders and the sheet
 * mechanics stay observable.
 */
const mockSheetProps: Record<string, unknown>[] = [];

jest.mock('@gorhom/bottom-sheet', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View, TextInput: RNTextInput } = jest.requireActual<
    typeof import('react-native')
  >('react-native');

  const BottomSheetModal = React.forwardRef(function BottomSheetModal(
    props: any,
    ref: any
  ) {
    mockSheetProps.push(props);

    React.useImperativeHandle(ref, () => ({
      present: jest.fn(),
      dismiss: jest.fn(),
      snapToIndex: jest.fn(),
    }));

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
 * update after the test ends. The icons are decorative here, so the test
 * renders a placeholder and keeps the output deterministic.
 */
jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

jest.mock('react-native-gesture-handler', () => ({
  ScrollView: jest.requireActual<typeof import('react-native')>('react-native')
    .ScrollView,
}));

const TOPIC_PLACEHOLDER = 'Ej: Capitales del mundo, Física cuántica...';
const TOPIC_ERROR = 'Ingresa un tema para generar preguntas';

const EMOJI_PATTERN =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/u;

function makeQuestion(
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

/**
 * Depth of the innermost container of `text` that also holds `sign`.
 * Used to prove that the written sign sits with the correct option.
 */
function innermostContainerWith(text: string, sign: string): number | null {
  const element = screen.getAllByText(text)[0];
  let node: ReactTestInstance | null = element.parent;

  let depth = 0;
  while (node) {
    depth += 1;

    const holds = node.findAll(
      (candidate) => candidate.props.children === sign,
      { deep: true }
    ).length;

    if (holds > 0) {
      return depth;
    }

    node = node.parent;
  }

  return null;
}

function renderModal(overrides: Partial<{ onClose: () => void }> = {}) {
  const onClose = overrides.onClose ?? jest.fn();
  const onAddQuestions = jest.fn();

  const utils = render(
    <AiGenerateModal visible onClose={onClose} onAddQuestions={onAddQuestions} />
  );

  return { ...utils, onClose, onAddQuestions };
}

beforeEach(() => {
  mockMutateSpy.mockClear();
  mockSheetProps.length = 0;
  mockGenerateMode = 'success';
  mockQuestions = [makeQuestion()];
});

describe('AiGenerateModal', () => {
  it('renders the topic field, the count stepper, the difficulty options and the generate action', () => {
    renderModal();

    expect(screen.getByLabelText('Tema')).toBeTruthy();
    expect(screen.getByPlaceholderText(TOPIC_PLACEHOLDER)).toBeTruthy();
    expect(screen.getByText('Cantidad de preguntas')).toBeTruthy();
    expect(screen.getByText('5')).toBeTruthy();
    expect(screen.getByText('Fácil')).toBeTruthy();
    expect(screen.getByText('Media')).toBeTruthy();
    expect(screen.getByText('Difícil')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Generar' })).toBeTruthy();
  });

  it('shows the topic validation error and does not generate when the topic is empty', () => {
    renderModal();

    fireEvent.press(screen.getByRole('button', { name: 'Generar' }));

    expect(screen.getByText(TOPIC_ERROR)).toBeTruthy();
    expect(mockMutateSpy).not.toHaveBeenCalled();
  });

  it('increments and decrements the count and stops at 1 and at 20', () => {
    renderModal();

    const minus = screen.getByLabelText('Menos preguntas');
    const plus = screen.getByLabelText('Más preguntas');

    fireEvent.press(plus);
    expect(screen.getByText('6')).toBeTruthy();

    fireEvent.press(minus);
    expect(screen.getByText('5')).toBeTruthy();

    for (let i = 0; i < 4; i += 1) {
      fireEvent.press(minus);
    }
    expect(screen.getByText('1')).toBeTruthy();

    fireEvent.press(minus);
    expect(screen.getByText('1')).toBeTruthy();

    for (let i = 0; i < 25; i += 1) {
      fireEvent.press(plus);
    }
    expect(screen.getByText('20')).toBeTruthy();

    fireEvent.press(plus);
    expect(screen.getByText('20')).toBeTruthy();
  });

  it('calls the generation hook with the trimmed topic, the count and the difficulty', () => {
    renderModal();

    fireEvent.changeText(
      screen.getByPlaceholderText(TOPIC_PLACEHOLDER),
      '  Capitales del mundo  '
    );
    fireEvent.press(screen.getByLabelText('Más preguntas'));
    fireEvent.press(screen.getByRole('button', { name: 'Fácil' }));
    fireEvent.press(screen.getByRole('button', { name: 'Generar' }));

    expect(mockMutateSpy).toHaveBeenCalledTimes(1);
    expect(mockMutateSpy).toHaveBeenCalledWith({
      topic: 'Capitales del mundo',
      count: 6,
      difficulty: 'easy',
    });
  });

  it('lists the generated questions and marks the correct option in writing', () => {
    mockQuestions = [makeQuestion(), makeQuestion({ question: 'Segunda pregunta' })];
    renderModal();

    fireEvent.changeText(screen.getByPlaceholderText(TOPIC_PLACEHOLDER), 'Historia');
    fireEvent.press(screen.getByRole('button', { name: 'Generar' }));

    expect(screen.getByText('2 pregunta(s) generada(s)')).toBeTruthy();
    expect(screen.getByText('¿Cuál es la capital de España?')).toBeTruthy();
    expect(screen.getByText('Segunda pregunta')).toBeTruthy();
    expect(screen.getAllByText('A) Madrid').length).toBe(mockQuestions.length);
    expect(screen.getAllByText('B) Lisboa').length).toBe(mockQuestions.length);
    expect(screen.getAllByText('C) París').length).toBe(mockQuestions.length);
    expect(screen.getAllByText('D) Roma').length).toBe(mockQuestions.length);

    const signs = screen.getAllByText('Correcta');
    expect(signs.length).toBe(mockQuestions.length);

    // The written sign belongs to the row of the correct option: the
    // container of "A) Madrid" that holds "Correcta" is tighter than the
    // container of "B) Lisboa" that holds it, which is the whole list.
    const correctDepth = innermostContainerWith('A) Madrid', 'Correcta');
    const wrongDepth = innermostContainerWith('B) Lisboa', 'Correcta');

    expect(correctDepth).not.toBeNull();
    expect(wrongDepth).not.toBeNull();
    expect(correctDepth as number).toBeLessThan(wrongDepth as number);
  });

  it('adds the generated questions and then closes the modal', () => {
    mockQuestions = [makeQuestion()];
    const { onAddQuestions, onClose } = renderModal();

    fireEvent.changeText(screen.getByPlaceholderText(TOPIC_PLACEHOLDER), 'Historia');
    fireEvent.press(screen.getByRole('button', { name: 'Generar' }));

    fireEvent.press(screen.getByRole('button', { name: 'Agregar 1 pregunta(s)' }));

    expect(onAddQuestions).toHaveBeenCalledTimes(1);
    expect(onAddQuestions).toHaveBeenCalledWith(mockQuestions);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows the error message when the generation fails', () => {
    mockGenerateMode = 'fail';
    renderModal();

    fireEvent.changeText(screen.getByPlaceholderText(TOPIC_PLACEHOLDER), 'Historia');
    fireEvent.press(screen.getByRole('button', { name: 'Generar' }));

    expect(screen.getByText('Error al generar preguntas')).toBeTruthy();
  });

  it('shows the fallback error message when the failure is not an Error instance', () => {
    mockGenerateMode = 'fail-string';
    renderModal();

    fireEvent.changeText(screen.getByPlaceholderText(TOPIC_PLACEHOLDER), 'Historia');
    fireEvent.press(screen.getByRole('button', { name: 'Generar' }));

    expect(screen.getByText('Error al generar preguntas')).toBeTruthy();
  });

  it('keeps the sheet mechanics of the modal', () => {
    renderModal();

    const props = mockSheetProps[mockSheetProps.length - 1];

    expect(props.snapPoints).toEqual(['50%']);
    expect(props.enableDynamicSizing).toBe(false);
    expect(props.enableContentPanningGesture).toBe(false);
    expect(props.topInset).toBe(20);
    expect(props.backdropComponent).toBeInstanceOf(Function);
  });

  it('paints the sheet with the token surface and the 16px radius', () => {
    renderModal();

    const props = mockSheetProps[mockSheetProps.length - 1];
    const background = StyleSheet.flatten(
      props.backgroundStyle as StyleProp<ViewStyle>
    ) as ViewStyle;
    const handle = StyleSheet.flatten(
      props.handleIndicatorStyle as StyleProp<ViewStyle>
    ) as ViewStyle;

    expect(background.backgroundColor).toBe(colors.surface);
    expect(background.borderTopLeftRadius).toBe(radii.lg);
    expect(background.borderTopRightRadius).toBe(radii.lg);
    expect(background.borderTopLeftRadius).toBe(16);
    expect(handle.backgroundColor).toBe(colors.borderStrong);
  });

  it('gives the stepper controls an accessible name and a target of at least 44pt', () => {
    renderModal();

    const minus = screen.getByLabelText('Menos preguntas');
    const plus = screen.getByLabelText('Más preguntas');

    for (const control of [minus, plus]) {
      expect(control.props.accessibilityRole).toBe('button');
      const style = styleOf(control);
      const target = style.minHeight ?? style.height ?? 0;
      expect(target).toBeGreaterThanOrEqual(44);
    }
  });

  it('announces the selected difficulty and marks it with the focused edge', () => {
    renderModal();

    const facil = screen.getByRole('button', { name: 'Fácil' });
    const media = screen.getByRole('button', { name: 'Media' });

    // The default difficulty is "Media"; it is the one that is announced as
    // selected and the one marked by the focused edge.
    expect(media.props.accessibilityState?.selected).toBe(true);
    expect(facil.props.accessibilityState?.selected).toBe(false);

    const selectedStyle = styleOf(media);
    expect(selectedStyle.borderColor).toBe(colors.borderStrong);
    // The option keeps the neutral surface of the sheet. A selection is never
    // marked by a status color: green is for outcomes, not for choices.
    expect(selectedStyle.backgroundColor).toBe(colors.surface);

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

  it('resets every field when the modal is closed', () => {
    const { onClose } = renderModal();

    fireEvent.changeText(screen.getByPlaceholderText(TOPIC_PLACEHOLDER), 'Historia');
    fireEvent.press(screen.getByLabelText('Más preguntas'));
    fireEvent.press(screen.getByRole('button', { name: 'Fácil' }));

    fireEvent.press(screen.getByLabelText('Cerrar'));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByPlaceholderText(TOPIC_PLACEHOLDER).props.value).toBe('');
    expect(screen.getByText('5')).toBeTruthy();
  });

  it('shows the generating state without the emoji', () => {
    mockGenerateMode = 'pending';
    renderModal();

    fireEvent.changeText(screen.getByPlaceholderText(TOPIC_PLACEHOLDER), 'Historia');
    fireEvent.press(screen.getByRole('button', { name: 'Generar' }));

    expect(screen.getByText(/Generando 5 pregunta\(s\) con IA/)).toBeTruthy();
  });

  it('carries no emoji and no accent', () => {
    renderModal();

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

  it('declares how the keyboard moves the sheet', () => {
    renderModal();

    // The sheet is short: it moves up with the keyboard, whole.
    expect(
      screen.UNSAFE_getByType(BottomSheetModal).props.keyboardBehavior
    ).toBe('interactive');
  });
});
