import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Game } from '../../game/entities/game.entity';
import { Question } from '../../question/entities/question.entity';
import { User } from '../../users/entities/user.entity';
import { Answer as AnswerEnum } from '../../question/enums/answer.enum';

@Entity()
export class Answer {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Game, (game) => game.answers, { onDelete: 'CASCADE' })
  game!: Game;

  @ManyToOne(() => Question, (question) => question.answers, {
    onDelete: 'CASCADE',
  })
  question!: Question;

  @ManyToOne(() => User, (user) => user.answers, { onDelete: 'CASCADE' })
  user!: User;

  @Column({ type: 'enum', enum: AnswerEnum })
  answer!: AnswerEnum;

  @Column({ type: 'boolean', name: 'is_correct', default: false })
  isCorrect!: boolean;

  @Column({ type: 'integer', name: 'response_time' })
  responseTime!: number;

  @Column({ type: 'integer', name: 'points_earned', default: 0 })
  pointsEarned!: number;

  @CreateDateColumn({ type: 'timestamp', name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamp', name: 'updated_at' })
  updatedAt!: Date;

  @DeleteDateColumn({ type: 'timestamp', name: 'deleted_at' })
  deletedAt!: Date;
}
