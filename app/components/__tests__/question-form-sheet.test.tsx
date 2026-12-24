import fs from 'fs';
import path from 'path';

import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import {
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { QuestionFormSheet } from '../question-form-sheet';
import { AnswerOption } from '@/types';
import type { CreateQuestionFormData } from '@/schemas/quiz';
import { colors, spacing } from '@/constants/design-system';

/**
 * The sheet is driven through its public interface only: the props it
 * receives and the controls it renders. The bottom sheet is replaced by a
 * surface that renders its children and exposes the same imperative handle,
 * so the sheet mechanics stay observable.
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
    React.createElement(View, { style: props.style }, props.children);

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

jest.mock('react-native-gesture-handler', () => ({
  ScrollView: jest.requireActual<typeof import('react-native')>('react-native')
    .ScrollView,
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

const VALID_QUESTION: CreateQuestionFormData = {
  question: '¿Cuál es la capital de Argentina?',
  optionA: 'Buenos Aires',
  optionB: 'Córdoba',
  optionC: 'Rosario',
  optionD: 'Mendoza',
  answer: AnswerOption.A,
};

const EMOJI_PATTERN =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/u;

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

function renderSheet(
  props: Partial<{
    visible: boolean;
    initialData: CreateQuestionFormData | null;
    onSubmit: (question: CreateQuestionFormData) => void;
    onClose: () => void;
  }> = {}
) {
  const onSubmit = props.onSubmit ?? jest.fn();
  const onClose = props.onClose ?? jest.fn();

  const utils = render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QuestionFormSheet
        visible={props.visible ?? true}
        initialData={props.initialData ?? null}
        onSubmit={onSubmit}
        onClose={onClose}
      />
    </SafeAreaProvider>
  );

  return { ...utils, onSubmit, onClose };
}

function fillQuestion(value: string) {
  fireEvent.changeText(screen.getByLabelText('Pregunta'), value);
}

function fillOption(label: string, value: string) {
  fireEvent.changeText(screen.getByLabelText(label), value);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockSheetHandles.length = 0;
  mockSheetProps.length = 0;
});

describe('QuestionFormSheet', () => {
  describe('add mode', () => {
    it('presents itself and titles the sheet "Agregar pregunta"', () => {
      renderSheet();

      expect(mockSheetHandles[mockSheetHandles.length - 1].present).toHaveBeenCalled();

      const header = screen.getByTestId('question-form-sheet-header');
      expect(within(header).getByText('Agregar pregunta')).toBeTruthy();
    });

    it('names what the sheet expects in its subtitle', () => {
      renderSheet();

      expect(screen.getByTestId('sheet-subtitle')).toBeTruthy();
    });

    it('renders the question field, the four options and the answer control', () => {
      renderSheet();

      expect(screen.getByLabelText('Pregunta')).toBeTruthy();
      expect(screen.getByLabelText('Opción A')).toBeTruthy();
      expect(screen.getByLabelText('Opción B')).toBeTruthy();
      expect(screen.getByLabelText('Opción C')).toBeTruthy();
      expect(screen.getByLabelText('Opción D')).toBeTruthy();

      expect(screen.getByLabelText('Respuesta A')).toBeTruthy();
      expect(screen.getByLabelText('Respuesta B')).toBeTruthy();
      expect(screen.getByLabelText('Respuesta C')).toBeTruthy();
      expect(screen.getByLabelText('Respuesta D')).toBeTruthy();
    });

    it('starts with an empty question and the first answer selected', () => {
      renderSheet();

      expect(screen.getByLabelText('Pregunta').props.value).toBe('');
      expect(screen.getByLabelText('Respuesta A')).toBeSelected();
      expect(screen.getByText('Correcta: A')).toBeTruthy();
    });

    it('calls onSubmit with the written question and then closes itself', async () => {
      const { onSubmit, onClose } = renderSheet();

      fillQuestion(VALID_QUESTION.question);
      fillOption('Opción A', VALID_QUESTION.optionA);
      fillOption('Opción B', VALID_QUESTION.optionB);
      fillOption('Opción C', VALID_QUESTION.optionC);
      fillOption('Opción D', VALID_QUESTION.optionD);
      fireEvent.press(screen.getByLabelText('Respuesta C'));

      fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1);
      });

      expect(onSubmit).toHaveBeenCalledWith({
        question: VALID_QUESTION.question,
        optionA: VALID_QUESTION.optionA,
        optionB: VALID_QUESTION.optionB,
        optionC: VALID_QUESTION.optionC,
        optionD: VALID_QUESTION.optionD,
        answer: AnswerOption.C,
      });

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('writes the validation failure and fires no onSubmit', async () => {
      const { onSubmit, onClose } = renderSheet();

      fillQuestion('hola');
      fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

      await waitFor(() => {
        expect(
          screen.getByText('La pregunta debe tener al menos 5 caracteres')
        ).toBeTruthy();
      });

      expect(onSubmit).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('edit mode', () => {
    it('titles the sheet "Editar pregunta"', () => {
      renderSheet({ initialData: VALID_QUESTION });

      const header = screen.getByTestId('question-form-sheet-header');
      expect(within(header).getByText('Editar pregunta')).toBeTruthy();
    });

    it('prefills the form with the given question', async () => {
      renderSheet({ initialData: VALID_QUESTION });

      await waitFor(() => {
        expect(screen.getByLabelText('Pregunta').props.value).toBe(
          VALID_QUESTION.question
        );
      });

      expect(screen.getByLabelText('Opción A').props.value).toBe(
        VALID_QUESTION.optionA
      );
      expect(screen.getByLabelText('Opción B').props.value).toBe(
        VALID_QUESTION.optionB
      );
      expect(screen.getByLabelText('Opción C').props.value).toBe(
        VALID_QUESTION.optionC
      );
      expect(screen.getByLabelText('Opción D').props.value).toBe(
        VALID_QUESTION.optionD
      );
      expect(screen.getByText('Correcta: A')).toBeTruthy();
    });

    it('offers the update action of the form', () => {
      renderSheet({ initialData: VALID_QUESTION });

      expect(
        screen.getByRole('button', { name: 'Actualizar pregunta' })
      ).toBeTruthy();
    });

    it('calls onSubmit with the edited question and then closes itself', async () => {
      const { onSubmit, onClose } = renderSheet({ initialData: VALID_QUESTION });

      await waitFor(() => {
        expect(screen.getByLabelText('Pregunta').props.value).toBe(
          VALID_QUESTION.question
        );
      });

      fireEvent.changeText(
        screen.getByLabelText('Pregunta'),
        '¿Cuál es la capital de Uruguay?'
      );
      fireEvent.press(screen.getByLabelText('Respuesta B'));

      fireEvent.press(
        screen.getByRole('button', { name: 'Actualizar pregunta' })
      );

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1);
      });

      expect(onSubmit).toHaveBeenCalledWith({
        question: '¿Cuál es la capital de Uruguay?',
        optionA: VALID_QUESTION.optionA,
        optionB: VALID_QUESTION.optionB,
        optionC: VALID_QUESTION.optionC,
        optionD: VALID_QUESTION.optionD,
        answer: AnswerOption.B,
      });

      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('closing', () => {
    it('closes from the header control without submitting anything', () => {
      const { onSubmit, onClose } = renderSheet();

      fillQuestion(VALID_QUESTION.question);

      fireEvent.press(screen.getByRole('button', { name: 'Cerrar' }));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('closes from the backdrop press without submitting anything', () => {
      const { onSubmit, onClose } = renderSheet();

      fillQuestion(VALID_QUESTION.question);

      fireEvent.press(screen.getByTestId('backdrop'));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('dismisses itself when it becomes invisible', () => {
      const { rerender } = renderSheet({ visible: true });

      expect(mockSheetHandles[mockSheetHandles.length - 1].present).toHaveBeenCalled();

      rerender(
        <SafeAreaProvider initialMetrics={METRICS}>
          <QuestionFormSheet
            visible={false}
            initialData={null}
            onSubmit={jest.fn()}
            onClose={jest.fn()}
          />
        </SafeAreaProvider>
      );

      expect(mockSheetHandles[mockSheetHandles.length - 1].dismiss).toHaveBeenCalled();
    });

    it('remounts the form empty each time the sheet opens again', () => {
      const element = (visible: boolean) => (
        <SafeAreaProvider initialMetrics={METRICS}>
          <QuestionFormSheet
            visible={visible}
            initialData={null}
            onSubmit={jest.fn()}
            onClose={jest.fn()}
          />
        </SafeAreaProvider>
      );
      const { rerender } = render(element(true));

      fillQuestion('Una pregunta escrita');
      expect(screen.getByLabelText('Pregunta').props.value).toBe(
        'Una pregunta escrita'
      );

      rerender(element(false));
      rerender(element(true));

      expect(screen.getByLabelText('Pregunta').props.value).toBe('');
    });
  });

  describe('the sheet mechanics', () => {
    it('keeps a taller detent than the AI sheet and no dynamic sizing', () => {
      renderSheet();

      const props = mockSheetProps[mockSheetProps.length - 1];

      expect(props.snapPoints).toEqual(['85%']);
      expect(props.enableDynamicSizing).toBe(false);
      expect(props.enableContentPanningGesture).toBe(false);
      expect(props.backdropComponent).toBeInstanceOf(Function);
      expect(props.topInset).toBe(spacing.xl);
    });

    it('paints the sheet with the shared sheet chrome', () => {
      renderSheet();

      const props = mockSheetProps[mockSheetProps.length - 1];
      const background = StyleSheet.flatten(
        props.backgroundStyle as StyleProp<ViewStyle>
      ) as ViewStyle;
      const handle = StyleSheet.flatten(
        props.handleIndicatorStyle as StyleProp<ViewStyle>
      ) as ViewStyle;

      expect(background.backgroundColor).toBe(colors.surface);
      expect(background.borderTopLeftRadius).toBe(16);
      expect(background.borderTopRightRadius).toBe(16);
      expect(handle.backgroundColor).toBe(colors.borderStrong);
    });

    it('scrolls its body and keeps the taps on the inputs', () => {
      renderSheet();

      const scroll = screen.getByTestId('question-form-sheet-body');

      expect(scroll.props.keyboardShouldPersistTaps).toBe('handled');
    });

    it('reserves the platform bottom inset instead of a hardcoded padding', () => {
      renderSheet();

      const body = styleOf(screen.getByTestId('question-form-sheet-content'));

      expect(body.paddingBottom).toBe(INSETS.bottom + spacing.lg);
    });

    it('gives every control an accessible name and a role and a touch target of at least 44pt', () => {
      renderSheet();

      for (const control of [
        screen.getByRole('button', { name: 'Cerrar' }),
        screen.getByRole('button', { name: 'Agregar pregunta' }),
        screen.getByLabelText('Respuesta A'),
        screen.getByLabelText('Respuesta B'),
        screen.getByLabelText('Respuesta C'),
        screen.getByLabelText('Respuesta D'),
      ]) {
        expect(control.props.accessibilityRole).toBe('button');
        const style = styleOf(control);
        const target = style.minHeight ?? style.height ?? 0;
        expect(target).toBeGreaterThanOrEqual(44);
      }
    });

    it('carries no emoji and no accent', () => {
      renderSheet();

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
  });

  it('reads every color and type value from the design tokens', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'question-form-sheet.tsx'),
      'utf8'
    );

    // A hex color never follows a word character, so an issue reference
    // such as "gorhom#1801" is not read as a color.
    expect(source).not.toMatch(/(?:^|[^\w])#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toMatch(/rgba?\(/);
    expect(source).not.toMatch(/shadow(Opacity|Radius|Color|Offset)/);
    expect(source).not.toMatch(/elevation/);
    expect(source).not.toMatch(/gradient/i);
  });

  it('declares how the keyboard moves the sheet', () => {
    renderSheet();

    // The sheet is tall: its content area shrinks by the height of the keyboard.
    expect(
      screen.UNSAFE_getByType(BottomSheetModal).props.keyboardBehavior
    ).toBe('extend');
  });
});
