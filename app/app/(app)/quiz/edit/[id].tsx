import { useLocalSearchParams } from 'expo-router';

import { QuizAuthoringScreen } from '@/components/quiz-authoring-screen';

/**
 * Quiz authoring — edit route.
 *
 * The route is a thin wrapper around the shared questions screen: it reads
 * the id of the quiz in the path and hands it over, with the edit mode, to
 * the screen that owns every rule of the authoring flow.
 *
 * The route adds no chrome, no styles and no state of its own: the shared
 * screen is the only thing it renders, and the screen answers with its own
 * loading and "Quiz no encontrado" states.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export default function EditQuizScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <QuizAuthoringScreen quizId={id ?? ''} mode="edit" />;
}
