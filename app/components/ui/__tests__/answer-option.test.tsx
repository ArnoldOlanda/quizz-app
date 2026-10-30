import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';

import { colors } from '@/constants/design-system';

import { AnswerOption } from '../answer-option';

const EMOJI_PATTERN =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/u;

function walk(node: unknown): unknown[] {
  if (Array.isArray(node)) {
    return node.flatMap((child) => walk(child));
  }

  if (!node || typeof node !== 'object') {
    return [];
  }

  const children = (node as { children?: unknown[] }).children ?? [];

  return [node, ...children.flatMap((child) => walk(child))];
}

function collectStyleValues(node: unknown): string[] {
  const values: string[] = [];

  for (const item of walk(node)) {
    const props = (item as { props?: Record<string, unknown> }).props;

    if (!props) {
      continue;
    }

    const style = (StyleSheet.flatten(props.style as ViewStyle) ??
      {}) as Record<string, unknown>;

    for (const value of Object.values(style)) {
      if (typeof value === 'string') {
        values.push(value);
      }
    }
  }

  return values;
}

function collectTextContent(node: unknown): string {
  return walk(node)
    .flatMap((item) => {
      const children = (item as { children?: unknown[] }).children ?? [];
      return children.filter((child): child is string => typeof child === 'string');
    })
    .join(' ');
}

describe('AnswerOption', () => {
  it('renders the option letter and the option text', () => {
    const { getByText } = render(
      <AnswerOption letter="A" text="París" onPress={() => {}} />
    );

    expect(getByText('A')).toBeTruthy();
    expect(getByText('París')).toBeTruthy();
  });

  it('exposes a button role and a spoken name for the option', () => {
    const { getByRole } = render(
      <AnswerOption letter="B" text="Berlín" onPress={() => {}} />
    );

    expect(getByRole('button', { name: 'Opción B: Berlín' })).toBeTruthy();
  });

  it('keeps an idle option neutral', () => {
    const { getByRole, toJSON } = render(
      <AnswerOption letter="A" text="París" onPress={() => {}} />
    );

    const optionStyle =
      StyleSheet.flatten(getByRole('button').props.style) ?? {};

    expect(optionStyle.backgroundColor).toBe(colors.surface);
    expect(optionStyle.borderColor).toBe(colors.border);

    const painted = collectStyleValues(toJSON());
    expect(painted).not.toContain(colors.success);
    expect(painted).not.toContain(colors.danger);
  });

  it('marks the picked option without using an outcome color', () => {
    const { getByRole, toJSON } = render(
      <AnswerOption
        letter="A"
        text="París"
        onPress={() => {}}
        state="selected"
      />
    );

    const option = getByRole('button');
    const optionStyle = StyleSheet.flatten(option.props.style) ?? {};

    expect(optionStyle.borderColor).toBe(colors.accent);
    expect(option.props.accessibilityState.selected).toBe(true);

    const painted = collectStyleValues(toJSON());
    expect(painted).not.toContain(colors.success);
    expect(painted).not.toContain(colors.danger);
  });

  it('marks the correct option with a status surface and a textual sign', () => {
    const { getByRole, getByText } = render(
      <AnswerOption
        letter="C"
        text="Roma"
        onPress={() => {}}
        state="correct"
      />
    );

    const optionStyle =
      StyleSheet.flatten(getByRole('button').props.style) ?? {};

    expect(optionStyle.backgroundColor).toBe(colors.successSurface);
    expect(optionStyle.borderColor).toBe(colors.success);
    expect(getByText('Correcta')).toBeTruthy();
    expect(getByRole('button', { name: 'Opción C: Roma. Correcta' })).toBeTruthy();
  });

  it('marks an incorrect option with a status surface and a textual sign', () => {
    const { getByRole, getByText } = render(
      <AnswerOption
        letter="D"
        text="Madrid"
        onPress={() => {}}
        state="incorrect"
      />
    );

    const optionStyle =
      StyleSheet.flatten(getByRole('button').props.style) ?? {};

    expect(optionStyle.backgroundColor).toBe(colors.dangerSurface);
    expect(optionStyle.borderColor).toBe(colors.danger);
    expect(getByText('Incorrecta')).toBeTruthy();
    expect(
      getByRole('button', { name: 'Opción D: Madrid. Incorrecta' })
    ).toBeTruthy();
  });

  it('announces the disabled state and refuses the press', () => {
    const onPress = jest.fn();
    const { getByRole } = render(
      <AnswerOption
        letter="A"
        text="París"
        onPress={onPress}
        state="disabled"
      />
    );

    const option = getByRole('button');
    expect(option.props.accessibilityState.disabled).toBe(true);

    fireEvent.press(option);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('renders a read only option without offering a button', () => {
    const { getByLabelText, queryByRole } = render(
      <AnswerOption letter="A" text="París" onPress={() => {}} readOnly />
    );

    expect(queryByRole('button')).toBeNull();
    expect(getByLabelText('Opción A: París')).toBeTruthy();
  });

  it('announces the written outcome of a read only option', () => {
    const { getByLabelText, getByText } = render(
      <AnswerOption
        letter="C"
        text="Roma"
        onPress={() => {}}
        state="correct"
        readOnly
      />
    );

    expect(getByText('Correcta')).toBeTruthy();
    expect(getByLabelText('Opción C: Roma. Correcta')).toBeTruthy();
  });

  it('keeps a read only option in the same visual language', () => {
    const { getByLabelText } = render(
      <AnswerOption
        letter="C"
        text="Roma"
        onPress={() => {}}
        state="correct"
        readOnly
      />
    );

    const optionStyle =
      StyleSheet.flatten(
        getByLabelText('Opción C: Roma. Correcta').props.style
      ) ?? {};

    expect(optionStyle.backgroundColor).toBe(colors.successSurface);
    expect(optionStyle.borderColor).toBe(colors.success);
  });

  it('calls onPress when the option is pressed', () => {
    const onPress = jest.fn();
    const { getByRole } = render(
      <AnswerOption letter="A" text="París" onPress={onPress} />
    );

    fireEvent.press(getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('keeps a touch target of at least 44 points', () => {
    const { getByRole } = render(
      <AnswerOption letter="A" text="París" onPress={() => {}} />
    );

    const optionStyle =
      StyleSheet.flatten(getByRole('button').props.style) ?? {};

    expect(optionStyle.minHeight).toBeGreaterThanOrEqual(44);
  });

  it('gives restrained feedback while pressed', () => {
    const { getByRole } = render(
      <AnswerOption letter="A" text="París" onPress={() => {}} />
    );

    const option = getByRole('button');
    const resting = StyleSheet.flatten(option.props.style) ?? {};

    fireEvent(option, 'pressIn');
    const pressed = StyleSheet.flatten(option.props.style) ?? {};

    expect(pressed.opacity).toBeLessThan(resting.opacity ?? 1);
    expect(pressed.opacity).toBeGreaterThanOrEqual(0.7);

    const scale = (pressed.transform as { scale?: number }[] | undefined)?.[0]
      ?.scale;
    expect(scale).toBeGreaterThanOrEqual(0.95);
    expect(scale).toBeLessThan(1);

    fireEvent(option, 'pressOut');
    const released = StyleSheet.flatten(option.props.style) ?? {};
    expect(released.opacity).toBe(resting.opacity);
    expect(released.transform).toBe(resting.transform);
  });

  it('renders no emoji and only semantic colors', () => {
    const { toJSON } = render(
      <AnswerOption
        letter="A"
        text="París"
        onPress={() => {}}
        state="correct"
      />
    );

    expect(EMOJI_PATTERN.test(collectTextContent(toJSON()))).toBe(false);

    const semantic = new Set<string>(Object.values(colors));

    for (const value of collectStyleValues(toJSON())) {
      if (value.startsWith('#') || value.startsWith('rgb')) {
        expect(semantic.has(value)).toBe(true);
      }
    }
  });
});
