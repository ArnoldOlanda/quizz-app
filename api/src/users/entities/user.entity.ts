import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Room } from '../../room/entities/room.entity';
import { EmailVerification } from '../../auth/entities/emailVerification.entity';
import { Role } from '../../auth/entities/role.entity';
import { Quiz } from '../../quiz/entities/quiz.entity';
import { Answer } from 'src/answer/entities/answer.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  email: string;

  @Column({ type: 'varchar', nullable: true })
  avatar: string | null;

  @Column({ type: 'varchar' })
  password: string;

  @Column({ type: 'boolean', default: false })
  isActive: boolean;

  @Column({ type: 'boolean', default: false })
  isSocialLogin: boolean;

  @Column({ type: 'varchar', nullable: true })
  socialProvider: string;

  @DeleteDateColumn({ type: 'timestamp', nullable: true })
  deletedAt: Date | null;

  @CreateDateColumn({ type: 'timestamp', name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp', name: 'updated_at' })
  updatedAt: Date;

  //Relations
  @ManyToMany(() => Role)
  @JoinTable()
  roles: Role[];

  @OneToMany(
    () => EmailVerification,
    (emailVerification) => emailVerification.user,
  )
  emailVerifications: EmailVerification[];

  @OneToMany(() => Room, (room) => room.host)
  roomsCreated: Room[];

  @OneToMany(() => Quiz, (quiz) => quiz.user)
  quizzesCreated: Quiz[];

  @OneToMany(() => Answer, (answer) => answer.user)
  answers: Answer[];
}
