import { render, screen } from '@testing-library/react-native';

import EditQuizScreen from '../edit/[id]';

/**
 * The route is a thin wrapper: the shared questions screen is the only thing
 * it renders. The screen is replaced by a stand-in that writes down the
 * props it receives and that mirrors its own states — the loading one and
 * the missing quiz one — so the suite reads the wiring of the route
 * through the public interface of the screen.
 */
const mockUseQuiz = jest.fn();

const mockParams: { id?: string } = { id: 'quiz-1' };

const mockState: {
  quiz: { id: string } | undefined;
  isLoading: boolean;
} = {
  quiz: { id: 'quiz-1' },
  isLoading: false,
};

// The factory resolves the mocks lazily: the hoisted factory runs before the
// module-level bindings are assigned.
jest.mock('@/hooks/use-quiz', () => ({
  useQuiz: (...args: unknown[]) => mockUseQuiz(...args),
}));

jest.mock('@/components/quiz-authoring-screen', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { Text, View } = jest.requireActual<typeof import('react-native')>(
    'react-native'
  );
  const { useQuiz } = jest.requireMock('@/hooks/use-quiz');

  function QuizAuthoringScreen({
    quizId,
    mode,
  }: {
    quizId: string;
    mode: string;
  }) {
    const { data: quiz, isLoading } = useQuiz(quizId);

    if (isLoading) {
      return React.createElement(View, { testID: 'quiz-authoring-loading' });
    }

    if (!quiz) {
      return React.createElement(
        View,
        { testID: 'quiz-authoring-not-found' },
        React.createElement(Text, null, 'Quiz no encontrado')
      );
    }

    return React.createElement(
      View,
      { testID: 'quiz-authoring-screen' },
      React.createElement(Text, { testID: 'quiz-authoring-mode' }, mode),
      React.createElement(Text, { testID: 'quiz-authoring-quiz-id' }, quizId)
    );
  }

  return { QuizAuthoringScreen };
});

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
}));

function renderEdit() {
  return render(<EditQuizScreen />);
}

beforeEach(() => {
  jest.clearAllMocks();

  mockParams.id = 'quiz-1';
  mockState.quiz = { id: 'quiz-1' };
  mockState.isLoading = false;

  mockUseQuiz.mockImplementation(() => ({
    data: mockState.quiz,
    isLoading: mockState.isLoading,
  }));
});

describe('EditQuizScreen', () => {
  it('renders the shared questions screen', () => {
    renderEdit();

    expect(screen.getAllByTestId('quiz-authoring-screen')).toHaveLength(1);
  });

  it('hands the screen the quiz id of the path', () => {
    mockParams.id = 'quiz-42';

    renderEdit();

    expect(screen.getByTestId('quiz-authoring-quiz-id')).toHaveTextContent(
      'quiz-42'
    );
  });

  it('hands the screen the edit mode', () => {
    renderEdit();

    expect(screen.getByTestId('quiz-authoring-mode')).toHaveTextContent('edit');
  });

  it('surfaces the loading state of the screen', () => {
    mockState.isLoading = true;

    renderEdit();

    expect(screen.getByTestId('quiz-authoring-loading')).toBeTruthy();
    expect(screen.queryByTestId('quiz-authoring-not-found')).toBeNull();
  });

  it('surfaces the missing quiz state of the screen', () => {
    mockState.quiz = undefined;

    renderEdit();

    expect(screen.getByTestId('quiz-authoring-not-found')).toBeTruthy();
    expect(screen.getAllByText('Quiz no encontrado')).toHaveLength(1);
  });

  it('hands an empty id to the screen when the parameter is missing', () => {
    mockParams.id = undefined;
    mockState.quiz = undefined;

    renderEdit();

    expect(mockUseQuiz).toHaveBeenCalledWith('');
    expect(screen.getByTestId('quiz-authoring-not-found')).toBeTruthy();
    expect(screen.getAllByText('Quiz no encontrado')).toHaveLength(1);
  });
});
