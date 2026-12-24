import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { ScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { CreateQuestionFormData } from '@/schemas/quiz';
import { spacing } from '@/constants/design-system';

import { QuestionForm } from './question-form';
import {
  SheetBackdrop,
  SheetHeader,
  sheetContentStyle,
  sheetHandleStyle,
  sheetSurfaceStyle,
} from './ui/sheet';

/**
 * Sheet of a manual question.
 *
 * The authoring screen keeps the list of questions and the actions; this
 * sheet holds the manual form, which only exists while the sheet is open. It
 * is a sibling of the AI generation sheet, and the two are never open at the
 * same time.
 *
 * The sheet wraps the existing `QuestionForm` without changing it: the form
 * keeps its own fields, its own labels, its own validation and its own
 * action. The sheet only names itself, scrolls the body and hands the written
 * question back.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */

// Stable identity: recreating the array on every render makes the sheet
// re-evaluate its detents for no reason.
const SNAP_POINTS = ['85%'];

export interface QuestionFormSheetProps {
  /** Whether the sheet is open. */
  visible: boolean;
  /** The question being edited, or `null`/`undefined` when adding a new one. */
  initialData?: CreateQuestionFormData | null;
  /** Receives the written question when the form is submitted. */
  onSubmit: (question: CreateQuestionFormData) => void;
  /** Called when the sheet closes, without a submission. */
  onClose: () => void;
}

export function QuestionFormSheet({
  visible,
  initialData,
  onSubmit,
  onClose,
}: QuestionFormSheetProps) {
  const insets = useSafeAreaInsets();
  const sheetRef = useRef<BottomSheetModal>(null);

  // True once the sheet asked to be closed, so the dismissal that follows
  // does not report the close a second time.
  const closeRequestedRef = useRef(false);

  // Each opening is a fresh form: the sheet remounts the form so an edited
  // question arrives prefilled and an added one arrives empty.
  // The key advances while rendering, when `visible` turns true, instead of
  // in an effect after the sheet opened.
  const [sessionKey, setSessionKey] = useState(0);
  const [wasVisible, setWasVisible] = useState(visible);

  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setSessionKey((key) => key + 1);
    }
  }

  const isEdit = !!initialData;

  useEffect(() => {
    if (visible) {
      closeRequestedRef.current = false;
      sheetRef.current?.present();
      return;
    }

    closeRequestedRef.current = true;
    sheetRef.current?.dismiss();
  }, [visible]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <SheetBackdrop {...props} />,
    []
  );

  const handleClose = useCallback(() => {
    closeRequestedRef.current = true;
    onClose();
  }, [onClose]);

  // The sheet was dismissed by a gesture: nobody asked for it, so the host
  // has to learn that it is closed.
  const handleDismiss = useCallback(() => {
    if (closeRequestedRef.current) {
      return;
    }

    closeRequestedRef.current = true;
    onClose();
  }, [onClose]);

  const handleSubmit = useCallback(
    (question: CreateQuestionFormData) => {
      onSubmit(question);
      handleClose();
    },
    [onSubmit, handleClose]
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      index={0}
      snapPoints={SNAP_POINTS}
      // The sheet is tall and its body scrolls: the content area shrinks
      // by the height of the keyboard instead of the sheet leaving the
      // screen.
      keyboardBehavior="extend"
      enableDynamicSizing={false}
      // The sheet's pan gesture competes with the body's scroll gesture on
      // Android and the scrollable stays locked (gorhom#1801). Disabling it
      // unlocks the content; the handle still drags the sheet and the
      // backdrop still closes it.
      enableContentPanningGesture={false}
      onDismiss={handleDismiss}
      backdropComponent={renderBackdrop}
      backgroundStyle={sheetSurfaceStyle}
      handleIndicatorStyle={sheetHandleStyle}
      topInset={spacing.xl}
    >
      <BottomSheetView style={sheetContentStyle}>
          <SheetHeader
            testID="question-form-sheet-header"
            title={isEdit ? 'Editar pregunta' : 'Agregar pregunta'}
            subtitle={
              isEdit
                ? 'Actualizá la pregunta y sus cuatro opciones'
                : 'Escribe la pregunta y sus cuatro opciones'
            }
            onClose={handleClose}
          />

          <ScrollView
            testID="question-form-sheet-body"
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
          >
            <View
              testID="question-form-sheet-content"
              style={[styles.form, { paddingBottom: insets.bottom + spacing.lg }]}
            >
              <QuestionForm
                key={sessionKey}
                onAdd={handleSubmit}
                onUpdate={isEdit ? handleSubmit : undefined}
                initialData={initialData ?? null}
              />
            </View>
          </ScrollView>
      </BottomSheetView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  form: {
    gap: spacing.lg,
  },
});
