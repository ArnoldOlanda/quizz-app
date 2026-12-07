import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  BottomSheetModal,
  BottomSheetBackdrop,
  BottomSheetFlatList,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';

import { useQuizzes } from '@/hooks/use-quiz';
import { useQuizSheetStore } from '@/stores/quiz-sheet.store';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';

import { AppButton } from './app-button';
import { EmptyState } from './empty-state';
import { QuizRow } from './quiz-row';

export interface QuizPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (quizId: string) => void | Promise<void>;
  title?: string;
  subtitle?: string;
}

/**
 * Bottom sheet that picks a quiz for a session.
 *
 * The sheet uses the semantic tokens: a near-black surface with a hairline
 * top edge, a compact header, and the shared library row for each quiz. The
 * empty state states what is missing and offers the one next action, without
 * an icon bubble.
 *
 * Direction contract: app/.impeccable/surfaces/app-app-layout-tsx.md
 */
export function QuizPickerModal({
  visible,
  onClose,
  onSelect,
  title = 'Elige un quiz',
  subtitle = 'Selecciona el quiz para esta partida',
}: QuizPickerModalProps) {
  const { data: quizzes, isLoading } = useQuizzes();
  const sheetRef = useRef<BottomSheetModal>(null);
  const openDetailsSheet = useQuizSheetStore((state) => state.openCreate);

  // The create sheet is a modal of its own: the picker dismisses itself
  // first and the sheet is presented once the picker is gone, so the two
  // modals are never stacked. The flag lives in a ref because the sheet
  // keeps the dismiss handler it was presented with, and that handler
  // would otherwise read a stale state.
  const pendingCreateRef = useRef(false);

  const snapPoints = useMemo(() => ['55%', '88%'], []);

  useEffect(() => {
    if (visible) {
      sheetRef.current?.present();
    } else {
      sheetRef.current?.dismiss();
    }
  }, [visible]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior="close"
      />
    ),
    [],
  );

  const handleSelect = useCallback(
    (quizId: string) => {
      onSelect(quizId);
      onClose();
    },
    [onSelect, onClose],
  );

  const handleCreateQuiz = useCallback(() => {
    pendingCreateRef.current = true;
    onClose();
  }, [onClose]);

  const handleDismiss = useCallback(() => {
    onClose();

    if (pendingCreateRef.current) {
      pendingCreateRef.current = false;
      openDetailsSheet();
    }
  }, [onClose, openDetailsSheet]);

  const hasQuizzes = (quizzes?.length ?? 0) > 0;

  return (
    <BottomSheetModal
      ref={sheetRef}
      index={0}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      onDismiss={handleDismiss}
      backdropComponent={renderBackdrop}
      backgroundStyle={styles.sheetBackground}
      handleIndicatorStyle={styles.handleIndicator}
      topInset={spacing.xl}
    >
      <BottomSheetView style={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>
          <Pressable
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            onPress={onClose}
            style={({ pressed }) => [
              styles.closeButton,
              pressed && styles.closeButtonPressed,
            ]}
          >
            <Ionicons name="close" size={20} color={colors.textMuted} />
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.textMuted} />
          </View>
        ) : !hasQuizzes ? (
          <EmptyState
            title="No tienes quizzes todavía"
            description="Crea tu primer quiz para empezar a jugar."
            action={
              <AppButton
                label="Crear quiz"
                icon="add"
                onPress={handleCreateQuiz}
              />
            }
          />
        ) : (
          <BottomSheetFlatList
            data={quizzes}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <QuizRow quiz={item} onPress={() => handleSelect(item.id)} />
            )}
          />
        )}
      </BottomSheetView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  sheetBackground: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
  },
  handleIndicator: {
    backgroundColor: colors.borderStrong,
    width: 40,
  },
  content: {
    // `height: '100%'` is required: with `flex: 1` the scrollable does not
    // resolve against the animated sheet height and the list cannot be
    // scrolled (gorhom/react-native-bottom-sheet#2559).
    height: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerText: {
    flex: 1,
    paddingRight: spacing.md,
  },
  title: {
    fontFamily: fontFamilies.semibold,
    fontWeight: fontWeights.semibold,
    fontSize: fontSizes.heading,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
  },
  closeButtonPressed: {
    opacity: 0.7,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
});
