import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateQuizDto } from './dto/createQuiz.dto';
import { UpdateQuizDto } from './dto/updateQuiz.dto';
import { Quiz } from './entities/quiz.entity';
import { QuizCategory } from './entities/quizCategory.entity';
import { User } from '../users/entities/user.entity';
import { Question } from '../question/entities/question.entity';

@Injectable()
export class QuizService {

  constructor(
    @InjectRepository(Quiz)
    private readonly quizRepository: Repository<Quiz>,
    @InjectRepository(QuizCategory)
    private readonly quizCategoryRepository: Repository<QuizCategory>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
  ) {}

  /**
   * Create a new quiz
   */
  async create(createQuizDto: CreateQuizDto): Promise<Quiz> {

    const quiz = this.quizRepository.create({
      name: createQuizDto.name,
      difficulty: createQuizDto.difficulty,
    });

    // Set category if provided
    if (createQuizDto.categoryId) {
      const category = await this.quizCategoryRepository.findOne({
        where: { id: createQuizDto.categoryId },
      });

      if (!category) {
        throw new NotFoundException(
          `Category with ID ${createQuizDto.categoryId} not found`,
        );
      }

      quiz.category = category;
    }

    // Set user if provided
    if (createQuizDto.userId) {
      const user = await this.userRepository.findOne({
        where: { id: createQuizDto.userId },
      });

      if (!user) {
        throw new NotFoundException(
          `User with ID ${createQuizDto.userId} not found`,
        );
      }

      quiz.user = user;
    }

    const savedQuiz = await this.quizRepository.save(quiz);
    return savedQuiz;
  }

  /**
   * Find all quizzes (excluding soft-deleted)
   */
  async findAll(): Promise<Quiz[]> {
    return this.quizRepository.find({
      relations: ['category', 'user', 'questions'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Find one quiz by ID
   */
  async findOne(id: string): Promise<Quiz> {
    const quiz = await this.quizRepository.findOne({
      where: { id },
      relations: ['category', 'user', 'questions', 'games'],
    });

    if (!quiz) {
      throw new NotFoundException(`Quiz with ID ${id} not found`);
    }

    return quiz;
  }

  /**
   * Find quizzes by category
   */
  async findByCategory(categoryId: string): Promise<Quiz[]> {
    return this.quizRepository.find({
      where: { category: { id: categoryId } },
      relations: ['category', 'user', 'questions'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Find quizzes by user
   */
  async findByUser(userId: string): Promise<Quiz[]> {
    return this.quizRepository.find({
      where: { user: { id: userId } },
      relations: ['category', 'user', 'questions'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Find quizzes by difficulty
   */
  async findByDifficulty(difficulty: string): Promise<Quiz[]> {
    return this.quizRepository.find({
      where: { difficulty: difficulty as any },
      relations: ['category', 'user', 'questions'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Update a quiz
   */
  async update(id: string, updateQuizDto: UpdateQuizDto): Promise<Quiz> {
    const quiz = await this.quizRepository.preload({
      id,
      ...updateQuizDto,
    });

    if (!quiz) {
      throw new NotFoundException(`Quiz with ID ${id} not found`);
    }

    // Update category if provided
    if (updateQuizDto.categoryId !== undefined) {
      if (updateQuizDto.categoryId === null) {
        quiz.category = null;
      } else {
        const category = await this.quizCategoryRepository.findOne({
          where: { id: updateQuizDto.categoryId },
        });

        if (!category) {
          throw new NotFoundException(
            `Category with ID ${updateQuizDto.categoryId} not found`,
          );
        }

        quiz.category = category;
      }
    }

    // Update user if provided
    if (updateQuizDto.userId !== undefined) {
      if (updateQuizDto.userId === null) {
        quiz.user = null;
      } else {
        const user = await this.userRepository.findOne({
          where: { id: updateQuizDto.userId },
        });

        if (!user) {
          throw new NotFoundException(
            `User with ID ${updateQuizDto.userId} not found`,
          );
        }

        quiz.user = user;
      }
    }

    const updatedQuiz = await this.quizRepository.save(quiz);
    return updatedQuiz;
  }

  /**
   * Soft delete a quiz and its questions (cascade)
   */
  async remove(id: string): Promise<void> {
    const quiz = await this.findOne(id);

    // Soft delete all questions belonging to this quiz (manual cascade)
    await this.questionRepository.softDelete({ quiz: { id } });

    // Soft delete the quiz
    await this.quizRepository.softDelete(id);
  }

  /**
   * Restore a soft-deleted quiz and its questions
   */
  async restore(id: string): Promise<Quiz> {
    await this.quizRepository.restore(id);

    const questions = await this.questionRepository.find({
      where: { quiz: { id } },
      withDeleted: true,
    });

    for (const question of questions) {
      if (question.deletedAt) {
        await this.questionRepository.restore(question.id);
      }
    }

    return this.findOne(id);
  }

  /**
   * Permanently delete a quiz (hard delete)
   */
  async permanentlyDelete(id: string): Promise<void> {
    const quiz = await this.quizRepository.findOne({
      where: { id },
      withDeleted: true,
    });

    if (!quiz) {
      throw new NotFoundException(`Quiz with ID ${id} not found`);
    }

    await this.questionRepository.delete({ quiz: { id } });
    await this.quizRepository.delete(id);
  }
}
