import { useLocalSearchParams } from 'expo-router';

import { QuizAuthoringScreen } from '@/components/quiz-authoring-screen';

/**
 * Quiz authoring — create route.
 *
 * The route is a thin wrapper around the shared questions screen: it reads
 * the id of the quiz the details sheet created and hands it over, with the
 * create mode, to the screen that owns every rule of the authoring flow.
 *
 * The route adds no chrome, no styles and no state of its own. When the
 * parameter is missing the screen receives an empty id and answers with its
 * own "Quiz no encontrado" state; the route does not add a second branch.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

export default function CreateQuizScreen() {
  const { quizId } = useLocalSearchParams<{ quizId: string }>();

  return <QuizAuthoringScreen quizId={quizId ?? ''} mode="create" />;
}
