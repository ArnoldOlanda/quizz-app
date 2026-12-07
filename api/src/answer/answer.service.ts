import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CreateAnswerDto } from './dto/create-answer.dto';
import { UpdateAnswerDto } from './dto/update-answer.dto';
import { Answer } from './entities/answer.entity';
import { Game } from '../game/entities/game.entity';
import { Question } from '../question/entities/question.entity';
import { User } from '../users/entities/user.entity';
import { AnswerStatisticsDto } from './dto/answer-statistics.dto';
import { GameResultsDto, PlayerResultDto, AnswerDetailDto } from './dto/game-results.dto';
import {
  PlayerGameSummaryDto,
  PlayerGamesPageDto,
} from './dto/player-games.dto';
import { calculatePoints } from '../game/scoring';

@Injectable()
export class AnswerService {
  constructor(
    @InjectRepository(Answer)
    private readonly answerRepository: Repository<Answer>,
    @InjectRepository(Game)
    private readonly gameRepository: Repository<Game>,
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * Create and save a player's answer
   */
  async create(createAnswerDto: CreateAnswerDto): Promise<Answer> {
    // Fetch related entities
    const game = await this.gameRepository.findOne({
      where: { id: createAnswerDto.gameId },
    });

    if (!game) {
      throw new NotFoundException(`Game with ID ${createAnswerDto.gameId} not found`);
    }

    const question = await this.questionRepository.findOne({
      where: { id: createAnswerDto.questionId },
    });

    if (!question) {
      throw new NotFoundException(`Question with ID ${createAnswerDto.questionId} not found`);
    }

    const user = await this.userRepository.findOne({
      where: { id: createAnswerDto.userId },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${createAnswerDto.userId} not found`);
    }

    // Create answer entity
    const answer = this.answerRepository.create({
      game,
      question,
      user,
      answer: createAnswerDto.answer,
      isCorrect: createAnswerDto.isCorrect,
      responseTime: createAnswerDto.responseTime,
      pointsEarned: calculatePoints(
        createAnswerDto.isCorrect,
        createAnswerDto.responseTime,
      ),
    });

    return this.answerRepository.save(answer);
  }

  /**
   * Find all answers for a specific game
   */
  async findByGame(gameId: string): Promise<Answer[]> {
    return this.answerRepository.find({
      where: { game: { id: gameId } },
      relations: ['user', 'question', 'game'],
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Find all answers from a specific player across all games
   */
  async findByPlayer(playerId: string): Promise<Answer[]> {
    return this.answerRepository.find({
      where: { user: { id: playerId } },
      relations: ['game', 'question', 'user'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Find a player's answers in a specific game
   */
  async findByGameAndPlayer(gameId: string, playerId: string): Promise<Answer[]> {
    return this.answerRepository.find({
      where: {
        game: { id: gameId },
        user: { id: playerId },
      },
      relations: ['question', 'user', 'game'],
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Calculate player statistics across all games
   */
  async getPlayerStatistics(playerId: string): Promise<AnswerStatisticsDto> {
    const answers = await this.findByPlayer(playerId);

    if (answers.length === 0) {
      return {
        totalGames: 0,
        totalAnswers: 0,
        correctAnswers: 0,
        incorrectAnswers: 0,
        accuracy: 0,
        averageScore: 0,
        averageResponseTime: 0,
        fastestResponse: 0,
        slowestResponse: 0,
      };
    }

    // Get unique games
    const uniqueGames = new Set(answers.map(a => a.game.id));
    const correctAnswers = answers.filter(a => a.isCorrect).length;
    const incorrectAnswers = answers.length - correctAnswers;
    
    // Calculate average response time
    const totalResponseTime = answers.reduce((sum, a) => sum + a.responseTime, 0);
    const averageResponseTime = totalResponseTime / answers.length;

    // Find fastest and slowest responses
    const responseTimes = answers.map(a => a.responseTime);
    const fastestResponse = Math.min(...responseTimes);
    const slowestResponse = Math.max(...responseTimes);

    // Average of the persisted points a player earned per game
    const totalPoints = answers.reduce((sum, a) => sum + a.pointsEarned, 0);
    const averageScore = Math.round(totalPoints / uniqueGames.size);

    return {
      totalGames: uniqueGames.size,
      totalAnswers: answers.length,
      correctAnswers,
      incorrectAnswers,
      accuracy: (correctAnswers / answers.length) * 100,
      averageScore,
      averageResponseTime: Math.round(averageResponseTime),
      fastestResponse,
      slowestResponse,
    };
  }

  /**
   * Personal history: one summary per game the player answered in, newest first
   */
  async getPlayerGames(
    playerId: string,
    page = 1,
    limit = 10,
  ): Promise<PlayerGamesPageDto> {
    const own = await this.findByPlayer(playerId);

    const ownByGame = new Map<string, Answer[]>();
    for (const answer of own) {
      const list = ownByGame.get(answer.game.id) ?? [];
      list.push(answer);
      ownByGame.set(answer.game.id, list);
    }

    const total = ownByGame.size;
    if (total === 0) {
      return { items: [], total: 0, page, limit };
    }

    const gameDate = (game: Game) =>
      (game.endedAt ?? game.startedAt ?? game.createdAt).getTime();

    const orderedGames = [...ownByGame.values()]
      .map((answers) => answers[0].game)
      .sort((a, b) => gameDate(b) - gameDate(a));
    const pageGames = orderedGames.slice((page - 1) * limit, page * limit);
    if (pageGames.length === 0) {
      return { items: [], total, page, limit };
    }

    const ids = pageGames.map((g) => g.id);
    const games = await this.gameRepository.find({
      where: { id: In(ids) },
      relations: ['quiz', 'quiz.questions'],
    });
    const gameById = new Map(games.map((g) => [g.id, g]));
    const everyAnswer = await this.answerRepository.find({
      where: { game: { id: In(ids) } },
      relations: ['user', 'game'],
      order: { createdAt: 'ASC' },
    });

    const items: PlayerGameSummaryDto[] = pageGames.map((summary) => {
      const game = gameById.get(summary.id);
      const pointsByPlayer = new Map<string, number>();
      for (const answer of everyAnswer) {
        if (answer.game.id !== summary.id) continue;
        pointsByPlayer.set(
          answer.user.id,
          (pointsByPlayer.get(answer.user.id) ?? 0) + answer.pointsEarned,
        );
      }
      // Same ordering as getGameResults, so both screens agree on the rank
      const ranking = [...pointsByPlayer.entries()].sort((a, b) => b[1] - a[1]);
      const mine = ownByGame.get(summary.id)!;

      return {
        gameId: summary.id,
        quizName: game?.quiz?.name ?? '',
        endedAt: summary.endedAt ?? null,
        rank: ranking.findIndex(([id]) => id === playerId) + 1,
        totalPlayers: ranking.length,
        points: pointsByPlayer.get(playerId) ?? 0,
        correctAnswers: mine.filter((a) => a.isCorrect).length,
        totalQuestions: game?.quiz?.questions?.length ?? 0,
      };
    });

    return { items, total, page, limit };
  }

  /**
   * Only people who took part in a game may read its answers and results
   */
  async assertParticipant(gameId: string, userId: string): Promise<void> {
    const game = await this.gameRepository.findOne({
      where: { id: gameId },
      relations: ['room', 'room.players'],
    });

    if (!game) {
      throw new NotFoundException(`Game with ID ${gameId} not found`);
    }

    const inRoom = game.room?.players?.some((p) => p.id === userId) ?? false;
    const answered = await this.answerRepository.exists({
      where: { game: { id: gameId }, user: { id: userId } },
    });

    if (!inRoom && !answered) {
      throw new ForbiddenException('You did not take part in this game');
    }
  }

  /**
   * Get complete game results with all player answers
   */
  async getGameResults(gameId: string): Promise<GameResultsDto> {
    const game = await this.gameRepository.findOne({
      where: { id: gameId },
      relations: ['quiz', 'quiz.questions', 'room', 'room.players'],
    });

    if (!game) {
      throw new NotFoundException(`Game with ID ${gameId} not found`);
    }

    const answers = await this.findByGame(gameId);

    // Group answers by player
    const playerAnswersMap = new Map<string, Answer[]>();
    answers.forEach(answer => {
      const playerId = answer.user.id;
      if (!playerAnswersMap.has(playerId)) {
        playerAnswersMap.set(playerId, []);
      }
      playerAnswersMap.get(playerId)!.push(answer);
    });

    // Calculate player results
    const players: PlayerResultDto[] = [];
    
    for (const [playerId, playerAnswers] of playerAnswersMap.entries()) {
      const correctAnswers = playerAnswers.filter(a => a.isCorrect).length;
      const totalResponseTime = playerAnswers.reduce((sum, a) => sum + a.responseTime, 0);
      
      const totalPoints = playerAnswers.reduce((sum, a) => sum + a.pointsEarned, 0);

      const answerDetails: AnswerDetailDto[] = playerAnswers.map(a => ({
        questionId: a.question.id,
        questionText: a.question.question,
        playerAnswer: a.answer,
        correctAnswer: a.question.answer,
        isCorrect: a.isCorrect,
        responseTime: a.responseTime,
        pointsEarned: a.pointsEarned,
      }));

      players.push({
        playerId,
        playerName: playerAnswers[0].user.name,
        totalAnswers: playerAnswers.length,
        correctAnswers,
        incorrectAnswers: playerAnswers.length - correctAnswers,
        totalPoints,
        accuracy: (correctAnswers / playerAnswers.length) * 100,
        averageResponseTime: Math.round(totalResponseTime / playerAnswers.length),
        rank: 0, // Will be set after sorting
        answers: answerDetails,
      });
    }

    // Sort by total points and assign ranks
    players.sort((a, b) => b.totalPoints - a.totalPoints);
    players.forEach((player, index) => {
      player.rank = index + 1;
    });

    return {
      gameId: game.id,
      quizName: game.quiz.name,
      totalQuestions: game.quiz.questions.length,
      startedAt: game.startedAt,
      endedAt: game.endedAt,
      players,
    };
  }

  /**
   * Find all answers (for admin purposes)
   */
  findAll(): Promise<Answer[]> {
    return this.answerRepository.find({
      relations: ['game', 'question', 'user'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Find one answer by ID
   */
  async findOne(id: string): Promise<Answer> {
    const answer = await this.answerRepository.findOne({
      where: { id },
      relations: ['game', 'question', 'user'],
    });

    if (!answer) {
      throw new NotFoundException(`Answer with ID ${id} not found`);
    }

    return answer;
  }

  /**
   * Update an answer (rarely used, but available)
   */
  async update(id: string, updateAnswerDto: UpdateAnswerDto): Promise<Answer> {
    const answer = await this.findOne(id);
    
    Object.assign(answer, updateAnswerDto);
    
    return this.answerRepository.save(answer);
  }

  /**
   * Soft delete an answer
   */
  async remove(id: string): Promise<void> {
    const answer = await this.findOne(id);
    await this.answerRepository.softDelete(id);
  }
}
