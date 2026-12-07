import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';

import { colors } from '@/constants/design-system';
import { AnswerOption, Difficulty, type Quiz } from '@/types';

import { QuizRow } from '../quiz-row';

/**
 * The vector icon font loads asynchronously and schedules a React state
 * update after the test ends. The icon is decorative, so the test renders a
 * placeholder and keeps the output deterministic.
 */
jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

const EMOJI_PATTERN =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/u;

function createQuiz(overrides: Partial<Quiz> = {}): Quiz {
  const questions = Array.from({ length: 12 }, (_, index) => ({
    id: `question-${index}`,
    question: `Pregunta ${index + 1}`,
    optionA: 'A',
    optionB: 'B',
    optionC: 'C',
    optionD: 'D',
    answer: AnswerOption.A,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }));

  return {
    id: 'quiz-1',
    name: 'Historia de Argentina',
    difficulty: Difficulty.MEDIUM,
    category: {
      id: 'category-1',
      name: 'Historia',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    user: null,
    questions,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function textContent(node: unknown): string {
  if (Array.isArray(node)) {
    return node.map((child) => textContent(child)).join(' ');
  }

  if (!node || typeof node !== 'object') {
    return '';
  }

  const children = (node as { children?: unknown[] }).children ?? [];

  return children
    .map((child) => (typeof child === 'string' ? child : textContent(child)))
    .join(' ');
}

describe('QuizRow', () => {
  it('shows the quiz name, difficulty, category and question count', () => {
    const { getByText } = render(
      <QuizRow quiz={createQuiz()} onPress={() => {}} />
    );

    expect(getByText('Historia de Argentina')).toBeTruthy();
    expect(getByText('Media')).toBeTruthy();
    expect(getByText('Historia · 12 preguntas')).toBeTruthy();
  });

  it('keeps the metadata secondary to the quiz name', () => {
    const { getByText } = render(
      <QuizRow quiz={createQuiz()} onPress={() => {}} />
    );

    const metaStyle = StyleSheet.flatten(
      getByText('Historia · 12 preguntas').props.style
    ) ?? {};
    const nameStyle = StyleSheet.flatten(
      getByText('Historia de Argentina').props.style
    ) ?? {};

    expect(metaStyle.color).toBe(colors.textSubtle);
    expect(nameStyle.color).toBe(colors.text);
  });

  it('names the row for assistive technology', () => {
    const { getByRole } = render(
      <QuizRow quiz={createQuiz()} onPress={() => {}} />
    );

    expect(
      getByRole('button', {
        name: 'Historia de Argentina. Dificultad Media. Categoría Historia. 12 preguntas',
      })
    ).toBeTruthy();
  });

  it('calls onPress when the row is pressed', () => {
    const onPress = jest.fn();
    const { getByRole } = render(
      <QuizRow quiz={createQuiz()} onPress={onPress} />
    );

    fireEvent.press(getByRole('button', { name: /Historia de Argentina/ }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('names the inline actions and keeps them apart from the row', () => {
    const onPress = jest.fn();
    const onEdit = jest.fn();
    const onDelete = jest.fn();

    const { getByRole } = render(
      <QuizRow
        quiz={createQuiz()}
        onPress={onPress}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );

    fireEvent.press(
      getByRole('button', { name: 'Editar Historia de Argentina' })
    );
    expect(onEdit).toHaveBeenCalledTimes(1);

    fireEvent.press(
      getByRole('button', { name: 'Eliminar Historia de Argentina' })
    );
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('omits the inline actions when no handler is given', () => {
    const { queryByRole } = render(
      <QuizRow quiz={createQuiz()} onPress={() => {}} />
    );

    expect(queryByRole('button', { name: /^Editar/ })).toBeNull();
    expect(queryByRole('button', { name: /^Eliminar/ })).toBeNull();
  });

  it('stays a flat row without a card or a shadow', () => {
    const { getByRole, toJSON } = render(
      <QuizRow quiz={createQuiz()} onPress={() => {}} />
    );

    const tree = toJSON();
    const root = (Array.isArray(tree) ? tree[0] : tree) as unknown as {
      props: { style: unknown };
    };
    const rowStyle: ViewStyle =
      StyleSheet.flatten(root.props.style as ViewStyle) ?? {};

    expect(rowStyle.backgroundColor).toBeUndefined();
    expect(rowStyle.borderRadius).toBeUndefined();
    expect(rowStyle.shadowOpacity).toBeUndefined();
    expect(rowStyle.shadowRadius).toBeUndefined();
    expect(rowStyle.elevation).toBeUndefined();

    const nameStyle = StyleSheet.flatten(
      getByRole('button', { name: /Historia de Argentina/ }).props.style
    ) ?? {};
    expect(nameStyle.shadowOpacity).toBeUndefined();
    expect(nameStyle.elevation).toBeUndefined();
  });

  it('renders no emoji', () => {
    const { toJSON } = render(
      <QuizRow quiz={createQuiz()} onPress={() => {}} />
    );

    expect(EMOJI_PATTERN.test(textContent(toJSON()))).toBe(false);
  });

  it('survives a quiz without a category', () => {
    const { getByText } = render(
      <QuizRow
        quiz={createQuiz({ category: null, questions: [] })}
        onPress={() => {}}
      />
    );

    expect(getByText('0 preguntas')).toBeTruthy();
  });
});
