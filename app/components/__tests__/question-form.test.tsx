import fs from 'fs';
import path from 'path';

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';

import { QuestionForm } from '../question-form';
import { AnswerOption } from '@/types';
import type { CreateQuestionFormData } from '@/schemas/quiz';

function styleOf(element: ReactTestInstance): ViewStyle {
  return StyleSheet.flatten(element.props.style as StyleProp<ViewStyle>) as ViewStyle;
}

const VALID_QUESTION: CreateQuestionFormData = {
  question: '¿Cuál es la capital de Argentina?',
  optionA: 'Buenos Aires',
  optionB: 'Córdoba',
  optionC: 'Rosario',
  optionD: 'Mendoza',
  answer: AnswerOption.A,
};

function fillQuestion(value: string) {
  fireEvent.changeText(screen.getByLabelText('Pregunta'), value);
}

function fillOption(label: string, value: string) {
  fireEvent.changeText(screen.getByLabelText(label), value);
}

describe('QuestionForm', () => {
  it('renders the five labelled fields and the four answer options', () => {
    render(<QuestionForm onAdd={jest.fn()} />);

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

  it('keeps the question field multiline', () => {
    render(<QuestionForm onAdd={jest.fn()} />);

    expect(screen.getByLabelText('Pregunta').props.multiline).toBe(true);
  });

  it('blocks the submit and shows the zod message for a too-short question', async () => {
    const onAdd = jest.fn();
    render(<QuestionForm onAdd={onAdd} />);

    fillQuestion('hola');
    fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

    await waitFor(() => {
      expect(screen.getByText('La pregunta debe tener al menos 5 caracteres')).toBeTruthy();
    });

    expect(onAdd).not.toHaveBeenCalled();
  });

  it('shows the zod message for a missing option', async () => {
    const onAdd = jest.fn();
    render(<QuestionForm onAdd={onAdd} />);

    fillQuestion('¿Cuál es la capital de Argentina?');
    fillOption('Opción A', 'Buenos Aires');
    fillOption('Opción B', 'Córdoba');
    fillOption('Opción C', 'Rosario');
    // Option D stays empty.
    fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

    await waitFor(() => {
      expect(screen.getByText('La opción D es obligatoria')).toBeTruthy();
    });

    expect(onAdd).not.toHaveBeenCalled();
  });

  it('shows every missing option message verbatim', async () => {
    render(<QuestionForm onAdd={jest.fn()} />);

    fillQuestion('¿Cuál es la capital de Argentina?');
    fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

    await waitFor(() => {
      expect(screen.getByText('La opción A es obligatoria')).toBeTruthy();
    });

    expect(screen.getByText('La opción B es obligatoria')).toBeTruthy();
    expect(screen.getByText('La opción C es obligatoria')).toBeTruthy();
    expect(screen.getByText('La opción D es obligatoria')).toBeTruthy();
  });

  it('shows the zod message for a question that is too long', async () => {
    render(<QuestionForm onAdd={jest.fn()} />);

    fillQuestion('a'.repeat(256));
    fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

    await waitFor(() => {
      expect(screen.getByText('Máximo 255 caracteres')).toBeTruthy();
    });
  });

  it('calls onAdd with the filled values and the chosen answer', async () => {
    const onAdd = jest.fn();
    render(<QuestionForm onAdd={onAdd} />);

    fillQuestion(VALID_QUESTION.question);
    fillOption('Opción A', VALID_QUESTION.optionA);
    fillOption('Opción B', VALID_QUESTION.optionB);
    fillOption('Opción C', VALID_QUESTION.optionC);
    fillOption('Opción D', VALID_QUESTION.optionD);

    fireEvent.press(screen.getByLabelText('Respuesta C'));
    fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

    await waitFor(() => {
      expect(onAdd).toHaveBeenCalledWith({
        question: VALID_QUESTION.question,
        optionA: VALID_QUESTION.optionA,
        optionB: VALID_QUESTION.optionB,
        optionC: VALID_QUESTION.optionC,
        optionD: VALID_QUESTION.optionD,
        answer: AnswerOption.C,
      });
    });
  });

  it('calls onUpdate instead of onAdd when initialData is present', async () => {
    const onAdd = jest.fn();
    const onUpdate = jest.fn();
    render(
      <QuestionForm
        onAdd={onAdd}
        onUpdate={onUpdate}
        initialData={{ ...VALID_QUESTION, answer: AnswerOption.B }}
      />
    );

    expect(screen.getByLabelText('Pregunta').props.value).toBe(VALID_QUESTION.question);
    expect(screen.getByLabelText('Opción A').props.value).toBe(VALID_QUESTION.optionA);

    fireEvent.press(screen.getByRole('button', { name: 'Actualizar pregunta' }));

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith({
        question: VALID_QUESTION.question,
        optionA: VALID_QUESTION.optionA,
        optionB: VALID_QUESTION.optionB,
        optionC: VALID_QUESTION.optionC,
        optionD: VALID_QUESTION.optionD,
        answer: AnswerOption.B,
      });
    });

    expect(onAdd).not.toHaveBeenCalled();
  });

  it('writes the chosen answer out in text under the selector', () => {
    render(<QuestionForm onAdd={jest.fn()} />);

    expect(screen.getByText('Correcta: A')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Respuesta B'));

    expect(screen.getByText('Correcta: B')).toBeTruthy();
    expect(screen.queryByText('Correcta: A')).toBeNull();
  });

  it('announces the selected answer with the selected state', () => {
    render(<QuestionForm onAdd={jest.fn()} />);

    expect(screen.getByLabelText('Respuesta A')).toBeSelected();
    expect(screen.getByLabelText('Respuesta B')).not.toBeSelected();

    fireEvent.press(screen.getByLabelText('Respuesta B'));

    expect(screen.getByLabelText('Respuesta B')).toBeSelected();
    expect(screen.getByLabelText('Respuesta A')).not.toBeSelected();
  });

  it('keeps every answer control above the 44px touch target', () => {
    render(<QuestionForm onAdd={jest.fn()} />);

    ['Respuesta A', 'Respuesta B', 'Respuesta C', 'Respuesta D'].forEach((name) => {
      expect(styleOf(screen.getByLabelText(name)).minHeight).toBeGreaterThanOrEqual(44);
    });
  });

  it('clears the form after a successful add', async () => {
    const onAdd = jest.fn();
    render(<QuestionForm onAdd={onAdd} />);

    fillQuestion(VALID_QUESTION.question);
    fillOption('Opción A', VALID_QUESTION.optionA);
    fillOption('Opción B', VALID_QUESTION.optionB);
    fillOption('Opción C', VALID_QUESTION.optionC);
    fillOption('Opción D', VALID_QUESTION.optionD);

    fireEvent.press(screen.getByRole('button', { name: 'Agregar pregunta' }));

    await waitFor(() => {
      expect(onAdd).toHaveBeenCalled();
    });

    expect(screen.getByLabelText('Pregunta').props.value).toBe('');
    expect(screen.getByLabelText('Opción A').props.value).toBe('');
    expect(screen.getByLabelText('Opción B').props.value).toBe('');
    expect(screen.getByLabelText('Opción C').props.value).toBe('');
    expect(screen.getByLabelText('Opción D').props.value).toBe('');
  });

  it('reads every color and type value from the design tokens', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'question-form.tsx'),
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
