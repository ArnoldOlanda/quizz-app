import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { Question } from './entities/question.entity';
import { Quiz } from '../quiz/entities/quiz.entity';
import { assertCanModifyQuiz, OwnershipActor } from '../quiz/quiz-ownership';

@Injectable()
export class QuestionService {
  private readonly logger = new Logger(QuestionService.name);

  constructor(
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    @InjectRepository(Quiz)
    private readonly quizRepository: Repository<Quiz>,
  ) {}

  /**
   * Create a new question
   */
  async create(
    createQuestionDto: CreateQuestionDto,
    actor: OwnershipActor,
  ): Promise<Question> {
    const quiz = await this.quizRepository.findOne({
      where: { id: createQuestionDto.quizId },
      relations: ['user'],
    });

    if (!quiz) {
      throw new NotFoundException(
        `Quiz with ID ${createQuestionDto.quizId} not found`,
      );
    }

    assertCanModifyQuiz(quiz, actor);

    const question = this.questionRepository.create({
      ...createQuestionDto,
      quiz,
    });

    return this.questionRepository.save(question);
  }

  /**
   * Find all questions (excluding soft-deleted).
   * If quizId is provided, returns only questions for that quiz.
   */
  async findAll(quizId?: string): Promise<Question[]> {
    if (quizId) {
      return this.findByQuiz(quizId);
    }
    return this.questionRepository.find({
      relations: ['quiz'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Find one question by ID
   */
  async findOne(id: string): Promise<Question> {
    const question = await this.questionRepository.findOne({
      where: { id },
      relations: ['quiz', 'answers'],
    });

    if (!question) {
      throw new NotFoundException(`Question with ID ${id} not found`);
    }

    return question;
  }

  /**
   * Find all questions for a specific quiz
   */
  async findByQuiz(quizId: string): Promise<Question[]> {
    const quiz = await this.quizRepository.findOne({
      where: { id: quizId },
    });

    if (!quiz) {
      throw new NotFoundException(`Quiz with ID ${quizId} not found`);
    }

    return this.questionRepository.find({
      where: { quiz: { id: quizId } },
      relations: ['quiz'],
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Get question count for a quiz
   */
  async countByQuiz(quizId: string): Promise<number> {
    return this.questionRepository.count({
      where: { quiz: { id: quizId } },
    });
  }

  /**
   * Loads the question with its quiz owner and checks the actor may modify it
   */
  private async assertCanModifyQuestion(
    id: string,
    actor: OwnershipActor,
  ): Promise<void> {
    const question = await this.questionRepository.findOne({
      where: { id },
      relations: ['quiz', 'quiz.user'],
    });

    if (!question) {
      throw new NotFoundException(`Question with ID ${id} not found`);
    }

    assertCanModifyQuiz(question.quiz, actor);
  }

  /**
   * Update a question
   */
  async update(
    id: string,
    updateQuestionDto: UpdateQuestionDto,
    actor: OwnershipActor,
  ): Promise<Question> {
    await this.assertCanModifyQuestion(id, actor);

    // quizId is immutable: never let it through, even if a caller passes it
    const { quizId: _ignored, ...changes } = updateQuestionDto as UpdateQuestionDto & {
      quizId?: string;
    };

    const question = await this.questionRepository.preload({
      id,
      ...changes,
    });

    if (!question) {
      throw new NotFoundException(`Question with ID ${id} not found`);
    }

    return await this.questionRepository.save(question);
  }

  /**
   * Soft delete a question
   */
  async remove(id: string, actor: OwnershipActor): Promise<void> {
    await this.assertCanModifyQuestion(id, actor);

    await this.questionRepository.softDelete(id);
  }

  /**
   * Restore a soft-deleted question
   */
  async restore(id: string): Promise<Question> {
    const question = await this.findOne(id);
    if(!question){
      throw new NotFoundException(`Question with ID ${id} not found`);
    }

    await this.questionRepository.restore(id);

    return this.findOne(id);
  }

  /**
   * Permanently delete a question (hard delete)
   */
  async permanentlyDelete(id: string): Promise<void> {

    const question = await this.questionRepository.findOne({
      where: { id },
      withDeleted: true,
    });

    if (!question) {
      throw new NotFoundException(`Question with ID ${id} not found`);
    }

    await this.questionRepository.delete(id);
  }

  /**
   * Bulk create questions for a quiz
   */
  async bulkCreate(
    quizId: string,
    questions: Omit<CreateQuestionDto, 'quizId'>[],
  ): Promise<Question[]> {

    // Verify quiz exists
    const quiz = await this.quizRepository.findOne({
      where: { id: quizId },
    });

    if (!quiz) {
      throw new NotFoundException(`Quiz with ID ${quizId} not found`);
    }

    const questionEntities = questions.map((q) =>
      this.questionRepository.create({
        ...q,
        quiz,
      }),
    );

    const savedQuestions = await this.questionRepository.save(questionEntities);

    return savedQuestions;
  }
}
