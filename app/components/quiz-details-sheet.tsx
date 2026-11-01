import { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { createQuizSchema, type CreateQuizFormData } from '@/schemas/quiz';
import { useCreateQuiz, useQuiz, useUpdateQuiz } from '@/hooks/use-quiz';
import { useQuizSheetStore } from '@/stores/quiz-sheet.store';
import { getErrorMessage } from '@/lib';
import { Difficulty } from '@/types';
import { colors, spacing } from '@/constants/design-system';

import { AppButton } from './ui/app-button';
import { DifficultySelector } from './ui/difficulty-selector';
import {
  SheetBackdrop,
  SheetHeader,
  SheetKeyboardAvoider,
  sheetHandleStyle,
  sheetSurfaceStyle,
} from './ui/sheet';
import { StatusNote } from './ui/status-note';
import { TextField } from './ui/text-field';

/**
 * Details sheet of a quiz: the name and the difficulty.
 *
 * One sheet serves both directions — creating a quiz and editing one — and
 * it owns the two mutations and the navigation that follows them. The host
 * only opens it, through the shared store, so the library and the quiz
 * picker reach the same sheet.
 *
 * The sheet keeps the rules the authoring screen stated: the same label and
 * placeholder for the name, the same written difficulty control, the same
 * schema and its own messages, and the same written API failure. It closes
 * itself on the backdrop press and on the header close, and a closed sheet
 * fires no mutation.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

// Stable identity: recreating the array on every render makes the sheet
// re-evaluate its detents for no reason.
const SNAP_POINTS = ['60%'];

const DEFAULT_VALUES: CreateQuizFormData = {
  name: '',
  difficulty: Difficulty.MEDIUM,
  categoryId: null,
};

export function QuizDetailsSheet() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const mode = useQuizSheetStore((state) => state.mode);
  const quizId = useQuizSheetStore((state) => state.quizId);
  const close = useQuizSheetStore((state) => state.close);

  const sheetRef = useRef<BottomSheetModal>(null);
  const isPresented = useRef(false);

  const createMutation = useCreateQuiz();
  const updateMutation = useUpdateQuiz();
  const { data: quiz } = useQuiz(quizId ?? '');

  const isEdit = mode === 'edit';

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateQuizFormData>({
    resolver: zodResolver(createQuizSchema),
    defaultValues: DEFAULT_VALUES,
  });

  // The form follows the mode: empty for a new quiz, the loaded quiz for an
  // edited one.
  useEffect(() => {
    if (mode === 'create') {
      reset(DEFAULT_VALUES);
      return;
    }

    if (mode === 'edit' && quiz) {
      reset({
        name: quiz.name,
        difficulty: quiz.difficulty,
        categoryId: null,
      });
    }
  }, [mode, quiz, reset]);

  // The sheet presents itself when the store opens it and dismisses itself
  // when the store closes it.
  useEffect(() => {
    if (mode) {
      sheetRef.current?.present();
      isPresented.current = true;
      return;
    }

    if (isPresented.current) {
      sheetRef.current?.dismiss();
      isPresented.current = false;
    }
  }, [mode]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <SheetBackdrop {...props} />,
    []
  );

  const handleClose = useCallback(() => {
    close();
  }, [close]);

  const handleDismiss = useCallback(() => {
    isPresented.current = false;
    close();
  }, [close]);

  const onSubmit = (data: CreateQuizFormData) => {
    if (isEdit && quizId) {
      updateMutation.mutate(
        {
          id: quizId,
          data: {
            name: data.name,
            difficulty: data.difficulty,
            categoryId: null,
          },
        },
        {
          onSuccess: () => {
            close();
            router.push(`/(app)/quiz/edit/${quizId}`);
          },
        }
      );
      return;
    }

    createMutation.mutate(
      {
        name: data.name,
        difficulty: data.difficulty,
        categoryId: null,
      },
      {
        onSuccess: (created) => {
          close();
          router.push({
            pathname: '/(app)/quiz/create',
            params: { quizId: created.id },
          });
        },
      }
    );
  };

  const mutationError = isEdit ? updateMutation.error : createMutation.error;
  const isPending = isEdit ? updateMutation.isPending : createMutation.isPending;

  return (
    <BottomSheetModal
      ref={sheetRef}
      index={0}
      snapPoints={SNAP_POINTS}
      // The sheet hugs its content: the action belongs to the bottom of the
      // sheet, and a stretched content pushes it past the frame.
      enableContentPanningGesture={false}
      onDismiss={handleDismiss}
      backdropComponent={renderBackdrop}
      backgroundStyle={sheetSurfaceStyle}
      handleIndicatorStyle={sheetHandleStyle}
      topInset={spacing.xl}
    >
      <BottomSheetView style={styles.content} testID="quiz-details-content">
        <SheetKeyboardAvoider behavior="padding">
          <SheetHeader
            title={isEdit ? 'Editar quiz' : 'Nuevo quiz'}
            subtitle={
              isEdit
                ? 'Actualizá el nombre y la dificultad del quiz'
                : 'Escribí el nombre y elegí la dificultad del quiz'
            }
            onClose={handleClose}
          />

          <View style={styles.body}>
            <Controller
              control={control}
              name="name"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextField
                  label="Nombre del quiz"
                  placeholder="Ej: Capitales del mundo"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  error={errors.name?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="difficulty"
              render={({ field: { onChange, value } }) => (
                <DifficultySelector value={value} onChange={onChange} showReadout />
              )}
            />

            {mutationError ? (
              <StatusNote
                testID="quiz-details-api-error"
                message={getErrorMessage(mutationError)}
              />
            ) : null}
          </View>

          <View
            testID="quiz-details-action"
            style={[styles.action, { paddingBottom: insets.bottom + spacing.lg }]}
          >
            <AppButton
              label={isEdit ? 'Guardar cambios' : 'Crear quiz'}
              fullWidth
              loading={isPending}
              onPress={handleSubmit(onSubmit)}
            />
          </View>
        </SheetKeyboardAvoider>
      </BottomSheetView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  content: {
    // The content sizes to its own height: a stretched content grows past
    // the frame of the sheet and the action falls out of it.
  },
  body: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.lg,
  },
  action: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
