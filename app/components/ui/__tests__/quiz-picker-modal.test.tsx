import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { QuizPickerModal } from '../quiz-picker-modal';
import { useQuizSheetStore } from '@/stores/quiz-sheet.store';
import type { Quiz } from '@/types';

/**
 * The picker is driven through its public interface: the rendered sheet, its
 * props and the store that opens the quiz details sheet.
 */

const mockQuizzesState: { data: Quiz[] } = { data: [] };
const mockOnSelect = jest.fn();

jest.mock('@/hooks/use-quiz', () => ({
  useQuizzes: () => ({
    data: mockQuizzesState.data,
    isLoading: false,
  }),
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

/**
 * The bottom sheet is replaced by a surface that renders its children and
 * exposes the same imperative handle: a dismissal reports the dismissal, the
 * way the real sheet does.
 */
jest.mock('@gorhom/bottom-sheet', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View, Pressable } = jest.requireActual<typeof import('react-native')>(
    'react-native'
  );

  const BottomSheetModal = React.forwardRef(function BottomSheetModal(
    props: any,
    ref: any
  ) {
    const { onDismiss } = props;

    const handle = React.useMemo(
      () => ({
        present: jest.fn(),
        dismiss: jest.fn(() => onDismiss?.()),
        snapToIndex: jest.fn(),
      }),
      [onDismiss]
    );

    React.useImperativeHandle(ref, () => handle, [handle]);

    return React.createElement(
      View,
      { testID: 'picker-sheet' },
      props.children
    );
  });

  const BottomSheetView = (props: any) =>
    React.createElement(View, { style: props.style }, props.children);

  const BottomSheetBackdrop = (props: any) =>
    React.createElement(Pressable, {
      testID: 'picker-backdrop',
      onPress: props.onPress,
    });

  const BottomSheetFlatList = (props: any) =>
    React.createElement(
      View,
      { testID: 'picker-list' } as any,
      (props.data ?? []).map((item: unknown, index: number) =>
        React.createElement(
          React.Fragment,
          { key: index },
          props.renderItem({ item, index })
        )
      ) as any
    );

  return { BottomSheetModal, BottomSheetView, BottomSheetBackdrop, BottomSheetFlatList };
});

function renderPicker() {
  function Host() {
    const [visible, setVisible] = useState(true);

    return (
      <QuizPickerModal
        visible={visible}
        onClose={() => setVisible(false)}
        onSelect={mockOnSelect}
      />
    );
  }

  return render(<Host />);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockQuizzesState.data = [];
  useQuizSheetStore.setState({ mode: null, quizId: null });
});

describe('QuizPickerModal', () => {
  it('offers the create action when the library is empty', () => {
    renderPicker();

    expect(screen.getByText('No tienes quizzes todavía')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Crear quiz' })).toBeTruthy();
  });

  it('opens the quiz details sheet from the empty state', async () => {
    renderPicker();

    fireEvent.press(screen.getByRole('button', { name: 'Crear quiz' }));

    // The picker dismisses itself first, so the two modals are never
    // stacked, and the details sheet opens once it is gone.
    await waitFor(() => {
      expect(useQuizSheetStore.getState().mode).toBe('create');
    });
  });

  it('keeps the details sheet closed when the picker is dismissed without creating', async () => {
    renderPicker();

    fireEvent.press(screen.getByRole('button', { name: 'Cerrar' }));

    await waitFor(() => {
      expect(useQuizSheetStore.getState().mode).toBeNull();
    });
  });

  it('selects the quiz and closes without opening the details sheet', async () => {
    mockQuizzesState.data = [
      {
        id: 'quiz-1',
        name: 'Trivia de Ada',
        difficulty: 'medium',
        category: null,
        user: null,
        questions: [],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      } as Quiz,
    ];

    renderPicker();

    fireEvent.press(screen.getByText('Trivia de Ada'));

    expect(mockOnSelect).toHaveBeenCalledWith('quiz-1');
    expect(useQuizSheetStore.getState().mode).toBeNull();
  });
});
