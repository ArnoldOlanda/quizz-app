import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  BottomSheetModal,
  BottomSheetBackdrop,
  BottomSheetFlatList,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';

import { useQuizzes } from '@/hooks/use-quiz';
import { Difficulty, type Quiz } from '@/types';
import { Colors } from '@/constants/theme';

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  [Difficulty.EASY]: 'Fácil',
  [Difficulty.MEDIUM]: 'Media',
  [Difficulty.HARD]: 'Difícil',
};

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  [Difficulty.EASY]: Colors.success,
  [Difficulty.MEDIUM]: Colors.warning,
  [Difficulty.HARD]: Colors.danger,
};

export interface QuizPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (quizId: string) => void | Promise<void>;
  title?: string;
  subtitle?: string;
}

export function QuizPickerModal({
  visible,
  onClose,
  onSelect,
  title = 'Elegí un quiz',
  subtitle = 'Seleccioná el quiz para esta partida',
}: QuizPickerModalProps) {
  const router = useRouter();
  const { data: quizzes, isLoading } = useQuizzes();
  const sheetRef = useRef<BottomSheetModal>(null);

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
    onClose();
    router.push('/(app)/quiz/create');
  }, [onClose, router]);

  const hasQuizzes = (quizzes?.length ?? 0) > 0;

  return (
    <BottomSheetModal
      ref={sheetRef}
      index={0}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      onDismiss={onClose}
      backdropComponent={renderBackdrop}
      backgroundStyle={styles.sheetBackground}
      handleIndicatorStyle={styles.handleIndicator}
      topInset={20}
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
            <Ionicons name="close" size={22} color={Colors.text} />
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : !hasQuizzes ? (
          <View style={styles.empty}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="book-outline" size={28} color={Colors.primary} />
            </View>
            <Text style={styles.emptyText}>No tenés quizzes todavía</Text>
            <Text style={styles.emptySubtext}>
              Creá tu primer quiz para empezar a jugar.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Crear quiz"
              onPress={handleCreateQuiz}
              style={({ pressed }) => [
                styles.emptyCta,
                pressed && styles.emptyCtaPressed,
              ]}
            >
              <Ionicons name="add" size={18} color={Colors.onPrimary} />
              <Text style={styles.emptyCtaText}>Crear quiz</Text>
            </Pressable>
          </View>
        ) : (
          <BottomSheetFlatList
            data={quizzes}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <QuizPickerCard
                quiz={item}
                onPress={() => handleSelect(item.id)}
              />
            )}
          />
        )}
      </BottomSheetView>
    </BottomSheetModal>
  );
}

interface QuizPickerCardProps {
  quiz: Quiz;
  onPress: () => void;
}

function QuizPickerCard({ quiz, onPress }: QuizPickerCardProps) {
  const chipColor = DIFFICULTY_COLORS[quiz.difficulty];
  const questionCount = quiz.questions?.length ?? 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Elegir quiz ${quiz.name}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.cardHeader}>
        <View style={[styles.difficultyChip, { backgroundColor: chipColor }]}>
          <Text style={styles.difficultyChipText}>
            {DIFFICULTY_LABELS[quiz.difficulty]}
          </Text>
        </View>
      </View>

      <Text style={styles.cardName} numberOfLines={2}>
        {quiz.name}
      </Text>

      <View style={styles.cardMeta}>
        <View style={styles.metaItem}>
          <Ionicons
            name="help-circle-outline"
            size={14}
            color={Colors.textMuted}
          />
          <Text style={styles.metaText}>
            {questionCount} {questionCount === 1 ? 'pregunta' : 'preguntas'}
          </Text>
        </View>
        {quiz.category ? (
          <View style={styles.metaItem}>
            <Ionicons
              name="pricetag-outline"
              size={14}
              color={Colors.textMuted}
            />
            <Text style={styles.metaText} numberOfLines={1}>
              {quiz.category.name}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sheetBackground: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  handleIndicator: {
    backgroundColor: Colors.borderStrong,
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
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerText: {
    flex: 1,
    paddingRight: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 4,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceMuted,
  },
  closeButtonPressed: {
    opacity: 0.7,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 12,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 24,
    gap: 6,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },
  emptyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    marginTop: 18,
  },
  emptyCtaPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  emptyCtaText: {
    color: Colors.onPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  card: {
    backgroundColor: Colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
  },
  cardPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.99 }],
    borderColor: Colors.primary,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  difficultyChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  difficultyChipText: {
    color: Colors.onPrimary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  cardName: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 10,
  },
  cardMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 13,
    color: Colors.textMuted,
  },
});
