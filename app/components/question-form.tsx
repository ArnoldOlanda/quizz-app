import { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createQuestionSchema, type CreateQuestionFormData } from '@/schemas/quiz';
import { AnswerOption } from '@/types';
import { AppButton } from '@/components/ui/app-button';
import { TextField } from '@/components/ui/text-field';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  radii,
  spacing,
} from '@/constants/design-system';

interface QuestionFormProps {
  onAdd: (question: CreateQuestionFormData) => void;
  onUpdate?: (question: CreateQuestionFormData) => void;
  initialData?: CreateQuestionFormData | null;
}

const ANSWER_OPTIONS = [
  AnswerOption.A,
  AnswerOption.B,
  AnswerOption.C,
  AnswerOption.D,
] as const;

export function QuestionForm({ onAdd, onUpdate, initialData }: QuestionFormProps) {
  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CreateQuestionFormData>({
    resolver: zodResolver(createQuestionSchema),
    defaultValues: {
      question: '',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      answer: AnswerOption.A,
    },
  });

  const isEditing = !!initialData;

  useEffect(() => {
    if (initialData) {
      reset(initialData);
    }
  }, [initialData, reset]);

  const onSubmit = (data: CreateQuestionFormData) => {
    if (isEditing && onUpdate) {
      onUpdate(data);
    } else {
      onAdd(data);
    }
    reset({
      question: '',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      answer: AnswerOption.A,
    });
  };

  return (
    <View style={styles.container}>
      <Controller
        control={control}
        name="question"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Pregunta"
            placeholder="Escribe la pregunta"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.question?.message}
            multiline
          />
        )}
      />

      <Controller
        control={control}
        name="optionA"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Opción A"
            placeholder="Opción A"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.optionA?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="optionB"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Opción B"
            placeholder="Opción B"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.optionB?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="optionC"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Opción C"
            placeholder="Opción C"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.optionC?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="optionD"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Opción D"
            placeholder="Opción D"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.optionD?.message}
          />
        )}
      />

      <View style={styles.answerGroup}>
        <Text style={styles.label}>Respuesta correcta</Text>

        <Controller
          control={control}
          name="answer"
          render={({ field: { onChange, value } }) => (
            <View style={styles.answerBlock}>
              <View style={styles.answerRow}>
                {ANSWER_OPTIONS.map((option) => {
                  const selected = value === option;

                  return (
                    <Pressable
                      key={option}
                      accessibilityRole="button"
                      accessibilityLabel={`Respuesta ${option}`}
                      accessibilityState={{ selected }}
                      onPress={() => onChange(option)}
                      style={[
                        styles.answerButton,
                        selected && styles.answerButtonSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.answerButtonText,
                          selected && styles.answerButtonTextSelected,
                        ]}
                      >
                        {option}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.answerReadout}>Correcta: {value}</Text>
            </View>
          )}
        />

        {errors.answer && (
          <Text accessibilityRole="alert" style={styles.error}>
            {errors.answer.message}
          </Text>
        )}
      </View>

      <AppButton
        label={isEditing ? 'Actualizar pregunta' : 'Agregar pregunta'}
        variant={isEditing ? 'secondary' : 'primary'}
        fullWidth
        onPress={handleSubmit(onSubmit)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  answerGroup: {
    gap: spacing.sm,
  },
  label: {
    color: colors.textMuted,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
  },
  answerBlock: {
    gap: spacing.sm,
  },
  answerRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  answerButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
  },
  answerButtonSelected: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceRaised,
  },
  answerButtonText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.medium,
    fontWeight: fontWeights.medium,
    fontSize: fontSizes.label,
  },
  answerButtonTextSelected: {
    color: colors.text,
  },
  answerReadout: {
    color: colors.text,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.label,
  },
  error: {
    color: colors.danger,
    fontFamily: fontFamilies.regular,
    fontWeight: fontWeights.regular,
    fontSize: fontSizes.caption,
  },
});
