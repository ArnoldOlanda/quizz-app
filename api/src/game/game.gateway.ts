import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  WebSocketServer,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { GameService } from './game.service';
import { CreateGameDto } from './dto/create-game.dto';
import { SubmitAnswerDto } from './dto/submit-answer.dto';
import { ReconnectGameDto } from './dto/reconnect-game.dto';
import { Logger } from '@nestjs/common';
import { AnswerService } from '../answer/answer.service';

@WebSocketGateway()
export class GameGateway implements OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(GameGateway.name);
  
  // Track active games and their state
  private gameStates = new Map<string, {
    currentQuestionIndex: number;
    questionStartTime: Date;
    playerAnswers: Map<string, { playerId: string; playerName: string; points: number; correctAnswers: number }>;
    answeredPlayers: Set<string>;
    timerInterval?: NodeJS.Timeout;
  }>();

  constructor(
    private readonly gameService: GameService,
    private readonly answerService: AnswerService,
  ) {}

  @SubscribeMessage('create-game')
  async create(@MessageBody() createGameDto: CreateGameDto) {
    const result = await this.gameService.create(createGameDto);
    this.server.to(result.room.roomCode).emit('game-created', result);
    return result;
  }

  @SubscribeMessage('start-game')
  async startGame(@MessageBody() gameId: string) {
    const result = await this.gameService.startGame(gameId);
    const roomCode = result.room.roomCode;

    // Initialize game state
    this.gameStates.set(gameId, {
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
    const { gameId, questionId, playerId, selectedOption, timeElapsed } = submitAnswerDto;
    const gameState = this.gameStates.get(gameId);

    if (!gameState) {
      return { error: 'Game not found or not started' };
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

    // Persist answer to database (async, non-blocking)
    this.answerService.create({
      gameId,
      questionId,
      userId: playerId,
      answer: selectedOption,
      isCorrect: result.isCorrect,
      responseTime: timeElapsed,
    }).catch(error => {
      this.logger.error(`Failed to save answer: ${error.message}`, error.stack);
    });

    // Emit answer received confirmation to the player
    socket.emit('answer-received', {
      questionId,
      received: true,
    });

    // Get game to check total players
    const game = await this.gameService.getGameState(gameId);
    
    // Check if all players have answered
    if (gameState.answeredPlayers.size === game.room.players.length) {
      this.endQuestion(gameId, game.room.roomCode);
    }

    return { success: true };
  }

  private async endQuestion(gameId: string, roomCode: string) {
    const gameState = this.gameStates.get(gameId);
    if (!gameState) return;

    // Clear timer
    if (gameState.timerInterval) {
      clearInterval(gameState.timerInterval);
      gameState.timerInterval = undefined;
    }

    const game = await this.gameService.getGameState(gameId);
    const question = game.quiz.questions[gameState.currentQuestionIndex];

    // Emit question ended with results
    this.server.to(roomCode).emit('question-ended', {
      questionNumber: gameState.currentQuestionIndex + 1,
      correctAnswer: question.answer,
      explanation: `The correct answer is ${question.answer}`,
    });

    // Calculate and emit leaderboard
    const leaderboard = await this.gameService.calculateLeaderboard(
      gameId,
      gameState.playerAnswers,
    );

    this.server.to(roomCode).emit('leaderboard-update', {
      questionNumber: gameState.currentQuestionIndex + 1,
      leaderboard,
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
    const { gameId, playerId } = reconnectDto;
    const gameState = this.gameStates.get(gameId);

    if (!gameState) {
      return { error: 'Game not found or already ended' };
    }

    const game = await this.gameService.getGameState(gameId);
    const playerStats = gameState.playerAnswers.get(playerId);

    // Join the room
    socket.join(game.room.roomCode);

    // Calculate current leaderboard
    const leaderboard = await this.gameService.calculateLeaderboard(
      gameId,
      gameState.playerAnswers,
    );

    // Send current game state
    socket.emit('game-state-sync', {
      currentQuestion: gameState.currentQuestionIndex + 1,
      totalQuestions: game.quiz.questions.length,
      yourScore: playerStats?.points || 0,
      leaderboard,
    });

    return { success: true };
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    // Note: We keep the game state in case player reconnects
    // You could add logic here to notify other players
  }
}
