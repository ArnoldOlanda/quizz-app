import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { colors } from '@/constants/design-system';

import { RondaRail } from '../ronda-rail';

const EMOJI_PATTERN =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/u;

function textContent(node: unknown): string {
  if (Array.isArray(node)) {
    return node.map((child) => textContent(child)).join(' ');
  }

  if (!node || typeof node !== 'object') {
    return '';
  }

  const children = (node as { children?: unknown[] }).children ?? [];

  return children
    .map((child) =>
      typeof child === 'string' ? child : textContent(child)
    )
    .join(' ');
}

describe('RondaRail', () => {
  it('shows the current question and the total', () => {
    const { getByText } = render(
      <RondaRail
        currentQuestion={3}
        totalQuestions={10}
        remainingSeconds={12}
        timeLimitSeconds={20}
      />
    );

    expect(getByText('Pregunta 3 de 10')).toBeTruthy();
  });

  it('shows the remaining time together with the time limit', () => {
    const { getByText } = render(
      <RondaRail
        currentQuestion={3}
        totalQuestions={10}
        remainingSeconds={12}
        timeLimitSeconds={20}
      />
    );

    expect(getByText('0:12 de 0:20')).toBeTruthy();
  });

  it('exposes the round progress as a progress bar', () => {
    const { getByRole } = render(
      <RondaRail
        currentQuestion={3}
        totalQuestions={10}
        remainingSeconds={12}
        timeLimitSeconds={20}
      />
    );

    expect(
      getByRole('progressbar', { value: { min: 0, max: 10, now: 3 } })
    ).toBeTruthy();
  });

  it('labels the remaining time for screen readers', () => {
    const { getByLabelText } = render(
      <RondaRail
        currentQuestion={3}
        totalQuestions={10}
        remainingSeconds={12}
        timeLimitSeconds={20}
      />
    );

    expect(getByLabelText('Quedan 12 segundos de 20 segundos')).toBeTruthy();
  });

  it('marks the time pressure with a sign and not only with color', () => {
    const { getByText, getByLabelText } = render(
      <RondaRail
        currentQuestion={3}
        totalQuestions={10}
        remainingSeconds={4}
        timeLimitSeconds={20}
      />
    );

    expect(getByText('Últimos 0:04 de 0:20')).toBeTruthy();
    expect(getByLabelText('Últimos 4 segundos de 20 segundos')).toBeTruthy();
  });

  it('stays calm while the round still has time', () => {
    const { queryByText } = render(
      <RondaRail
        currentQuestion={3}
        totalQuestions={10}
        remainingSeconds={14}
        timeLimitSeconds={20}
      />
    );

    expect(queryByText(/Últimos/)).toBeNull();
  });

  it('paints the current progress with the accent and nothing else', () => {
    const { getByTestId, toJSON } = render(
      <RondaRail
        currentQuestion={3}
        totalQuestions={10}
        remainingSeconds={12}
        timeLimitSeconds={20}
      />
    );

    const fillStyle = StyleSheet.flatten(getByTestId('ronda-rail-fill').props.style) ?? {};

    expect(fillStyle.backgroundColor).toBe(colors.accent);
    expect(fillStyle.width).toBe('30%');
    expect(EMOJI_PATTERN.test(textContent(toJSON()))).toBe(false);
  });

  it('survives a round without questions', () => {
    const { getByText, getByTestId, getByRole } = render(
      <RondaRail
        currentQuestion={0}
        totalQuestions={0}
        remainingSeconds={12}
        timeLimitSeconds={20}
      />
    );

    expect(getByText('Sin preguntas')).toBeTruthy();

    const fillStyle =
      StyleSheet.flatten(getByTestId('ronda-rail-fill').props.style) ?? {};
    expect(fillStyle.width).toBe('0%');

    expect(
      getByRole('progressbar', { value: { min: 0, max: 0, now: 0 } })
    ).toBeTruthy();
  });

  it('survives a question without a time limit', () => {
    const { getByText, getByLabelText } = render(
      <RondaRail
        currentQuestion={1}
        totalQuestions={5}
        remainingSeconds={0}
        timeLimitSeconds={0}
      />
    );

    expect(getByText('Sin límite')).toBeTruthy();
    expect(getByLabelText('Sin límite de tiempo')).toBeTruthy();
  });
});
