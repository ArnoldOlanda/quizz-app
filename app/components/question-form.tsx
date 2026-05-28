import { useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createQuestionSchema, type CreateQuestionFormData } from '@/schemas/quiz';
import { AnswerOption } from '@/types';

interface QuestionFormProps {
  onAdd: (question: CreateQuestionFormData) => void;
  onUpdate?: (question: CreateQuestionFormData) => void;
  initialData?: CreateQuestionFormData | null;
}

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
      <View style={styles.inputGroup}>
        <Text style={styles.label}>Pregunta</Text>
        <Controller
          control={control}
          name="question"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, errors.question && styles.inputError]}
              placeholder="Escribe la pregunta"
              placeholderTextColor="#999"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              multiline
            />
          )}
        />
        {errors.question && <Text style={styles.error}>{errors.question.message}</Text>}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Opción A</Text>
        <Controller
          control={control}
          name="optionA"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, errors.optionA && styles.inputError]}
              placeholder="Opción A"
              placeholderTextColor="#999"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.optionA && <Text style={styles.error}>{errors.optionA.message}</Text>}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Opción B</Text>
        <Controller
          control={control}
          name="optionB"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, errors.optionB && styles.inputError]}
              placeholder="Opción B"
              placeholderTextColor="#999"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.optionB && <Text style={styles.error}>{errors.optionB.message}</Text>}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Opción C</Text>
        <Controller
          control={control}
          name="optionC"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, errors.optionC && styles.inputError]}
              placeholder="Opción C"
              placeholderTextColor="#999"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.optionC && <Text style={styles.error}>{errors.optionC.message}</Text>}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Opción D</Text>
        <Controller
          control={control}
          name="optionD"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, errors.optionD && styles.inputError]}
              placeholder="Opción D"
              placeholderTextColor="#999"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.optionD && <Text style={styles.error}>{errors.optionD.message}</Text>}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Respuesta correcta</Text>
        <Controller
          control={control}
          name="answer"
          render={({ field: { onChange, value } }) => (
            <View style={styles.answerContainer}>
              {[AnswerOption.A, AnswerOption.B, AnswerOption.C, AnswerOption.D].map((option) => (
                <Pressable
                  key={option}
                  style={[
                    styles.answerButton,
                    value === option && styles.answerButtonActive,
                  ]}
                  onPress={() => onChange(option)}
                >
                  <Text
                    style={[
                      styles.answerButtonText,
                      value === option && styles.answerButtonTextActive,
                    ]}
                  >
                    {option}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        />
        {errors.answer && <Text style={styles.error}>{errors.answer.message}</Text>}
      </View>

      <Pressable style={[styles.button, isEditing && styles.buttonEditing]} onPress={handleSubmit(onSubmit)}>
        <Text style={styles.buttonText}>{isEditing ? 'Actualizar pregunta' : 'Agregar pregunta'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  inputError: {
    borderColor: '#ef4444',
  },
  error: {
    fontSize: 12,
    color: '#ef4444',
    marginTop: 4,
  },
  answerContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  answerButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  answerButtonActive: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  answerButtonText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
  answerButtonTextActive: {
    color: '#fff',
  },
  button: {
    backgroundColor: '#f3f4f6',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  buttonEditing: {
    backgroundColor: '#fef3c7',
    borderColor: '#f59e0b',
  },
  buttonText: {
    color: '#0a7ea4',
    fontSize: 16,
    fontWeight: '600',
  },
});
