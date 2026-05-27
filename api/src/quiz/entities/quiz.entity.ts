import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { QuizCategory } from './quizCategory.entity';
import { Difficulty } from '../enums/difficulty.enum';
import { User } from '../../users/entities/user.entity';
import { Question } from '../../question/entities/question.entity';
import { Game } from '../../game/entities/game.entity';

@Entity()
export class Quiz {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @ManyToOne(() => QuizCategory, (quizCategory) => quizCategory.quizzes, { onDelete: 'SET NULL', nullable: true })
  category: QuizCategory | null;

  @Column({ type: 'enum', enum: Difficulty })
  difficulty: Difficulty;

  @ManyToOne(() => User, (user) => user.quizzesCreated, { onDelete: 'SET NULL', nullable: true })
  user: User | null;

  @CreateDateColumn({ type: 'timestamp', name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp', name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamp', name: 'deleted_at', nullable: true })
  deletedAt: Date;

  //Relations
  @OneToMany(() => Question, (question) => question.quiz)
  questions: Question[];

  @OneToMany(() => Game, (game) => game.quiz)
  games: Game[];
}
