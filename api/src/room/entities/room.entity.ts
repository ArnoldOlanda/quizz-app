import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { RoomStatus } from '../enums/roomStatus.enum';
import { User } from '../../users/entities/user.entity';
import { Game } from '../../game/entities/game.entity';

@Entity()
export class Room {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', name: 'room_code', length: 8, unique: true }) // e.g., "ABCD1234"
  roomCode: string;

  @Column({ type: 'enum', enum: RoomStatus, default: 'waiting' })
  status: RoomStatus;

  @ManyToOne(() => User, (user) => user.roomsCreated, { onDelete: 'SET NULL', nullable: true })
  host: User | null;

  @CreateDateColumn({ type: 'timestamp', name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp', name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamp', name: 'deleted_at', nullable: true })
  deletedAt: Date;

  //Relations
  @ManyToMany(() => User)
  @JoinTable()
  players: User[];

  @OneToMany(() => Game, (game) => game.room)
  games: Game[];
}
