import { calculatePoints } from './scoring';
import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateGameDto } from './dto/create-game.dto';
import { UpdateGameDto } from './dto/update-game.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Game } from './entities/game.entity';
import { Repository } from 'typeorm';
import { Room } from 'src/room/entities/room.entity';
import { Quiz } from 'src/quiz/entities/quiz.entity';
import { RoomStatus } from 'src/room/enums/roomStatus.enum';

@Injectable()
export class GameService {
  constructor(
    @InjectRepository(Game)
    private readonly gameRepository: Repository<Game>,
    @InjectRepository(Room)
    private readonly roomRepository: Repository<Room>,
    @InjectRepository(Quiz)
    private readonly quizRepository: Repository<Quiz>,
  ) {}

  async create(createGameDto: CreateGameDto) {
    const room = await this.roomRepository.findOne({
      where: { id: createGameDto.roomId },
    });
    const quiz = await this.quizRepository.findOne({
      where: { id: createGameDto.quizId },
      relations: ['questions'],
    });

    if (!room || !quiz) {
      throw new NotFoundException('Room or Quiz with the given ID not found');
    }

    const newGame = this.gameRepository.create({
      room: room,
      quiz: quiz,
      startedAt: new Date(),
    });

    room.status = RoomStatus.WAITING;

    const savedGame = await this.gameRepository.save(newGame);

    return this.gameRepository.findOneOrFail({
      where: { id: savedGame.id },
      relations: ['room', 'room.players', 'quiz', 'quiz.questions'],
    });
  }

  /** Host id of a room, or null when the room is missing or has no host. */
  async getHostIdOfRoom(roomId: string): Promise<string | null> {
    const room = await this.roomRepository.findOne({
      where: { id: roomId },
      relations: ['host'],
    });
    return room?.host?.id ?? null;
  }

  /** Host id of the room that owns the game, or null when missing or hostless. */
  async getHostIdOfGame(gameId: string): Promise<string | null> {
    const game = await this.gameRepository.findOne({
      where: { id: gameId },
      relations: ['room', 'room.host'],
    });
    return game?.room?.host?.id ?? null;
  }

  async startGame(gameId: string) {
    const game = await this.gameRepository.findOne({
      where: { id: gameId },
      relations: ['room', 'room.players', 'quiz', 'quiz.questions'],
    });

    if (!game) {
      throw new NotFoundException('Game with the given ID not found');
    }

    game.room.status = RoomStatus.IN_PROGRESS;
    game.startedAt = new Date();

    // Game.room has no cascade: persist the room status explicitly.
    await this.roomRepository.save(game.room);
    return this.gameRepository.save(game);
  }

  async getGameState(gameId: string) {
    const game = await this.gameRepository.findOne({
      where: { id: gameId },
      relations: ['room', 'room.players', 'quiz', 'quiz.questions', 'answers', 'answers.user'],
    });

    if (!game) {
      throw new NotFoundException('Game with the given ID not found');
    }

    return game;
  }

  async submitAnswer(gameId: string, questionId: string, playerId: string, selectedOption: string, timeElapsed: number) {
    const game = await this.gameRepository.findOne({
      where: { id: gameId },
      relations: ['quiz', 'quiz.questions'],
    });

    if (!game) {
      throw new NotFoundException('Game with the given ID not found');
    }

    const question = game.quiz.questions.find(q => q.id === questionId);
    if (!question) {
      throw new NotFoundException('Question not found in this quiz');
    }

    const isCorrect = question.answer === selectedOption;
    
    const points = calculatePoints(isCorrect, timeElapsed);

    return {
      isCorrect,
      points,
      correctAnswer: question.answer,
    };
  }

  async calculateLeaderboard(gameId: string, answers: Map<string, { playerId: string, playerName: string, points: number, correctAnswers: number }>) {
    const leaderboard = Array.from(answers.values())
      .sort((a, b) => b.points - a.points)
      .map((player, index) => ({
        ...player,
        rank: index + 1,
        medal: index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : null,
      }));

    return leaderboard;
  }

  async endGame(gameId: string) {
    const game = await this.gameRepository.findOne({
      where: { id: gameId },
      relations: ['room', 'room.players', 'quiz', 'quiz.questions', 'answers', 'answers.user'],
    });

    if (!game) {
      throw new NotFoundException('Game with the given ID not found');
    }

    game.endedAt = new Date();
    game.room.status = RoomStatus.FINISHED;

    // Game.room has no cascade: persist the room status explicitly.
    await this.roomRepository.save(game.room);
    return this.gameRepository.save(game);
  }

  async reconnectToGame(gameId: string, playerId: string) {
    const game = await this.gameRepository.findOne({
      where: { id: gameId },
      relations: ['room', 'room.players', 'quiz', 'quiz.questions', 'answers', 'answers.user'],
    });

    if (!game) {
      throw new NotFoundException('Game with the given ID not found');
    }

    // Find player's answers
    const playerAnswers = game.answers.filter(a => a.user.id === playerId);

    return {
      game,
      currentQuestion: playerAnswers.length + 1,
      playerAnswers,
    };
  }
}
