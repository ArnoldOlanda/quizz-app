import { Answer } from 'src/answer/entities/answer.entity';
import { Quiz } from 'src/quiz/entities/quiz.entity';
import { Room } from 'src/room/entities/room.entity';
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

@Entity()
export class Game {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Room, (room) => room.games, { onDelete: 'SET NULL', nullable: true })
  room: Room;

  @ManyToOne(() => Quiz, (quiz) => quiz.games, { onDelete: 'SET NULL', nullable: true })
  quiz: Quiz;

  @Column({ type: 'timestamp', name: 'started_at', nullable: true })
  startedAt: Date;

  @Column({ type: 'timestamp', name: 'ended_at', nullable: true })
  endedAt: Date;

  @CreateDateColumn({ type: 'timestamp', name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp', name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamp', name: 'deleted_at' })
  deletedAt: Date;

  //Relations
  @OneToMany(() => Answer, (answer) => answer.game)
  answers: Answer[];
}
