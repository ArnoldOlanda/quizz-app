import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { GameService } from './game.service';
import { CreateGameDto } from './dto/create-game.dto';
import { SubmitAnswerDto } from './dto/submit-answer.dto';
import { ReconnectGameDto } from './dto/reconnect-game.dto';
import { Logger } from '@nestjs/common';
import { AnswerService } from '../answer/answer.service';
import {
  toGameStateSyncPayload,
  toPositionsLeaderboard,
  toQuestionEndedPayload,
} from './live-payloads';
import { PendingAnswers } from './pending-answers';
import { WsAuthService } from 'src/auth/ws/ws-auth.service';
import { getSocketUser } from 'src/auth/ws/socket-user';

@WebSocketGateway()
export class GameGateway implements OnGatewayInit, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(GameGateway.name);
  
  // Track active games and their state
  private gameStates = new Map<string, {
    roomCode: string;
    currentQuestionIndex: number;
    questionStartTime: Date;
    playerAnswers: Map<string, { playerId: string; playerName: string; points: number; correctAnswers: number }>;
    answeredPlayers: Set<string>;
    /** True from the moment a question closes until the next one starts. */
    questionEnded?: boolean;
    timerInterval?: NodeJS.Timeout;
  }>();

  // Answer saves still in flight, awaited before the game is closed
  private readonly pendingAnswers = new PendingAnswers();

  constructor(
    private readonly gameService: GameService,
    private readonly answerService: AnswerService,
    private readonly wsAuth: WsAuthService,
  ) {}

  afterInit(server: Server) {
    this.wsAuth.attach(server);
  }

  /** Error ack when the socket is unauthenticated or not the host; undefined when allowed. */
  private async denyUnlessHost(
    socket: Socket,
    getHostId: () => Promise<string | null>,
  ): Promise<{ error: string } | undefined> {
    const user = getSocketUser(socket);
    if (!user) return { error: 'Unauthorized' };
    const hostId = await getHostId();
    if (!hostId || hostId !== user.id) return { error: 'Only the host can do this' };
    return undefined;
  }

  @SubscribeMessage('create-game')
  async create(
    @MessageBody() createGameDto: CreateGameDto,
    @ConnectedSocket() socket: Socket,
  ) {
    const denied = await this.denyUnlessHost(
      socket,
      () => this.gameService.getHostIdOfRoom(createGameDto.roomId),
    );
    if (denied) return denied;

    const result = await this.gameService.create(createGameDto);
    this.server.to(result.room.roomCode).emit('game-created', result);
    return result;
  }

  @SubscribeMessage('start-game')
  async startGame(
    @MessageBody() gameId: string,
    @ConnectedSocket() socket: Socket,
  ) {
    const denied = await this.denyUnlessHost(
      socket,
      () => this.gameService.getHostIdOfGame(gameId),
    );
    if (denied) return denied;

    const result = await this.gameService.startGame(gameId);
    const roomCode = result.room.roomCode;

    // Initialize game state
    this.gameStates.set(gameId, {
      roomCode,
      currentQuestionIndex: 0,
      questionStartTime: new Date(),
      playerAnswers: new Map(
        result.room.players.map(p => [
          p.id,
          { playerId: p.id, playerName: p.name, points: 0, correctAnswers: 0 }
        ])
      ),
      answeredPlayers: new Set(),
    });

    // Emit game started event
    this.server.to(roomCode).emit('game-started', {
      gameId: result.id,
      roomCode: result.room.roomCode,
      quiz: {
        id: result.quiz.id,
        name: result.quiz.name,
        difficulty: result.quiz.difficulty,
      },
      totalQuestions: result.quiz.questions.length,
      players: result.room.players.map(p => ({ id: p.id, name: p.name })),
    });

    // Start first question after a short delay
    setTimeout(() => this.startQuestion(gameId, roomCode), 3000);

    return result;
  }

  private async startQuestion(gameId: string, roomCode: string) {
    const gameState = this.gameStates.get(gameId);
    if (!gameState) return;

    const game = await this.gameService.getGameState(gameId);
    const question = game.quiz.questions[gameState.currentQuestionIndex];

    if (!question) {
      // No more questions, end the game
      await this.endGameFlow(gameId, roomCode);
      return;
    }

    // Reset answered players for this question
    gameState.answeredPlayers.clear();
    gameState.questionEnded = false;
    gameState.questionStartTime = new Date();

    // Emit question started
    this.server.to(roomCode).emit('question-started', {
      questionNumber: gameState.currentQuestionIndex + 1,
      question: {
        id: question.id,
        text: question.question,
        options: [question.optionA, question.optionB, question.optionC, question.optionD],
        timeLimit: 30, // 30 seconds per question
      },
      timeRemaining: 30,
    });

    // Start timer
    let timeRemaining = 30;
    gameState.timerInterval = setInterval(() => {
      timeRemaining--;
      
      this.server.to(roomCode).emit('timer-update', {
        questionNumber: gameState.currentQuestionIndex + 1,
        timeRemaining,
      });

      if (timeRemaining <= 0) {
        this.endQuestion(gameId, roomCode);
      }
    }, 1000);
  }

  @SubscribeMessage('submit-answer')
  async submitAnswer(
    @MessageBody() submitAnswerDto: SubmitAnswerDto,
    @ConnectedSocket() socket: Socket,
  ) {
    const { gameId, questionId, selectedOption, timeElapsed } = submitAnswerDto;
    const user = getSocketUser(socket);
    if (!user) return { error: 'Unauthorized' };
    const playerId = user.id;
    const gameState = this.gameStates.get(gameId);

    if (!gameState) {
      return { error: 'Game not found or not started' };
    }

    if (!gameState.playerAnswers.has(playerId)) {
      return { error: 'Not a player in this game' };
    }

    // Check if player already answered this question
    if (gameState.answeredPlayers.has(playerId)) {
      return { error: 'Already answered this question' };
    }

    // Mark player as answered
    gameState.answeredPlayers.add(playerId);

    // Validate and score the answer
    const result = await this.gameService.submitAnswer(
      gameId,
      questionId,
      playerId,
      selectedOption,
      timeElapsed,
    );

    // Update player stats
    const playerStats = gameState.playerAnswers.get(playerId);
    if (playerStats) {
      playerStats.points += result.points;
      if (result.isCorrect) {
        playerStats.correctAnswers++;
      }
    }

    // Persist answer to database (non-blocking for the player, but tracked so
    // the end of the game waits for it)
    this.pendingAnswers.track(
      gameId,
      this.answerService.create({
        gameId,
        questionId,
        userId: playerId,
        answer: selectedOption,
        isCorrect: result.isCorrect,
        responseTime: timeElapsed,
      }).catch(error => {
        this.logger.error(`Failed to save answer: ${error.message}`, error.stack);
      }),
    );

    // Emit answer received confirmation to the player
    socket.emit('answer-received', {
      questionId,
      received: true,
    });

    // Do not hold the player's ack while the question closes
    this.endQuestionIfEveryoneAnswered(gameId).catch(error => {
      this.logger.error(`Failed to check the answers: ${error.message}`, error.stack);
    });

    return { success: true };
  }

  /**
   * Closes the question early once every connected player answered. Players
   * who left the room are not waited for; with nobody connected the timer runs.
   */
  private async endQuestionIfEveryoneAnswered(gameId: string) {
    const gameState = this.gameStates.get(gameId);
    if (!gameState || gameState.questionEnded) return;

    const sockets = await this.server.in(gameState.roomCode).fetchSockets();
    const connectedPlayerIds = new Set<string>();
    for (const connected of sockets) {
      const id = (connected.data as { user?: { id?: string } } | undefined)?.user?.id;
      if (id && gameState.playerAnswers.has(id)) connectedPlayerIds.add(id);
    }

    if (connectedPlayerIds.size === 0) return;
    for (const id of connectedPlayerIds) {
      if (!gameState.answeredPlayers.has(id)) return;
    }

    await this.endQuestion(gameId, gameState.roomCode);
  }

  private async endQuestion(gameId: string, roomCode: string) {
    const gameState = this.gameStates.get(gameId);
    if (!gameState || gameState.questionEnded) return;
    // The timer and the last answer can both close the same question
    gameState.questionEnded = true;

    // Clear timer
    if (gameState.timerInterval) {
      clearInterval(gameState.timerInterval);
      gameState.timerInterval = undefined;
    }

    const game = await this.gameService.getGameState(gameId);
    const question = game.quiz.questions[gameState.currentQuestionIndex];

    // Emit question ended: no correctness is revealed until the game ends
    this.server
      .to(roomCode)
      .emit('question-ended', toQuestionEndedPayload(gameState.currentQuestionIndex + 1));

    // Calculate and emit leaderboard
    const leaderboard = await this.gameService.calculateLeaderboard(
      gameId,
      gameState.playerAnswers,
    );

    this.server.to(roomCode).emit('leaderboard-update', {
      questionNumber: gameState.currentQuestionIndex + 1,
      leaderboard: toPositionsLeaderboard(leaderboard),
    });

    // Move to next question or end game
    gameState.currentQuestionIndex++;
    
    if (gameState.currentQuestionIndex < game.quiz.questions.length) {
      // Start next question after delay
      setTimeout(() => this.startQuestion(gameId, roomCode), 5000);
    } else {
      // End game
      setTimeout(() => this.endGameFlow(gameId, roomCode), 3000);
    }
  }

  private async endGameFlow(gameId: string, roomCode: string) {
    const gameState = this.gameStates.get(gameId);
    if (!gameState) return;

    // Clear any remaining timer
    if (gameState.timerInterval) {
      clearInterval(gameState.timerInterval);
    }

    // Make sure every answer is persisted before the results can be fetched
    await this.pendingAnswers.settle(gameId);

    // End the game in database
    const game = await this.gameService.endGame(gameId);

    // Calculate final leaderboard
    const finalLeaderboard = await this.gameService.calculateLeaderboard(
      gameId,
      gameState.playerAnswers,
    );

    // Calculate statistics
    const totalPoints = Array.from(gameState.playerAnswers.values()).reduce(
      (sum, p) => sum + p.points,
      0,
    );
    const averageScore = totalPoints / gameState.playerAnswers.size;

    // Emit game ended
    this.server.to(roomCode).emit('game-ended', {
      gameId: game.id,
      endedAt: game.endedAt,
      finalLeaderboard,
      statistics: {
        totalQuestions: game.quiz.questions.length,
        averageScore: Math.round(averageScore),
      },
    });

    // Clean up game state
    this.gameStates.delete(gameId);
  }

  @SubscribeMessage('reconnect-to-game')
  async reconnectToGame(
    @MessageBody() reconnectDto: ReconnectGameDto,
    @ConnectedSocket() socket: Socket,
  ) {
    const { gameId } = reconnectDto;
    const user = getSocketUser(socket);
    if (!user) return { error: 'Unauthorized' };
    const gameState = this.gameStates.get(gameId);

    if (!gameState) {
      return { error: 'Game not found or already ended' };
    }

    if (!gameState.playerAnswers.has(user.id)) {
      return { error: 'Not a player in this game' };
    }

    const game = await this.gameService.getGameState(gameId);

    // Join the room
    socket.join(game.room.roomCode);

    // Calculate current leaderboard
    const leaderboard = await this.gameService.calculateLeaderboard(
      gameId,
      gameState.playerAnswers,
    );

    // Send current game state
    socket.emit(
      'game-state-sync',
      toGameStateSyncPayload({
        currentQuestion: gameState.currentQuestionIndex + 1,
        totalQuestions: game.quiz.questions.length,
        leaderboard,
      }),
    );

    return { success: true };
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    // Note: We keep the game state in case player reconnects
    // You could add logic here to notify other players
  }
}
