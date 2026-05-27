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
import { Answer as AnswerEnum } from '../enums/answer.enum';
import { Quiz } from '../../quiz/entities/quiz.entity';
import { Answer } from '../../answer/entities/answer.entity';

@Entity()
export class Question {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Quiz, (quiz) => quiz.questions, { onDelete: 'CASCADE' })
  quiz: Quiz;

  @Column({ type: 'varchar', length: 255 })
  question: string;

  @Column({ type: 'varchar', length: 255 })
  optionA: string;

  @Column({ type: 'varchar', length: 255 })
  optionB: string;

  @Column({ type: 'varchar', length: 255 })
  optionC: string;

  @Column({ type: 'varchar', length: 255 })
  optionD: string;

  @Column({ type: 'enum', enum: AnswerEnum })
  answer: AnswerEnum;

  @CreateDateColumn({ type: 'timestamp', name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp', name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamp', name: 'deleted_at', nullable: true })
  deletedAt: Date;

  //Relations
  @OneToMany(() => Answer, (answer) => answer.question)
  answers: Answer[];
}
