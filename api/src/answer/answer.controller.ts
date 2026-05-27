import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AnswerService } from './answer.service';
import { Auth } from '../auth/decorators/auth.decorator';

@ApiTags('answers')
@Controller('answers')
export class AnswerController {
  constructor(private readonly answerService: AnswerService) {}

  @Get('game/:gameId')
  @ApiResponse({
    status: 200,
    description: 'Returns all answers for a specific game',
  })
  @ApiResponse({ status: 404, description: 'Game not found' })
  async getGameAnswers(@Param('gameId') gameId: string) {
    return this.answerService.findByGame(gameId);
  }

  @Get('game/:gameId/results')
  @ApiResponse({
    status: 200,
    description: 'Returns complete game results with player statistics',
  })
  @ApiResponse({ status: 404, description: 'Game not found' })
  async getGameResults(@Param('gameId') gameId: string) {
    return this.answerService.getGameResults(gameId);
  }

  @ApiBearerAuth()
  @Auth()
  @Get('player/:playerId')
  @ApiResponse({
    status: 200,
    description: 'Returns all answers from a specific player',
  })
  @ApiResponse({ status: 404, description: 'Player not found' })
  async getPlayerAnswers(@Param('playerId') playerId: string) {
    return this.answerService.findByPlayer(playerId);
  }

  @ApiBearerAuth()
  @Auth()
  @Get('player/:playerId/statistics')
  @ApiResponse({
    status: 200,
    description: 'Returns player statistics across all games',
  })
  @ApiResponse({ status: 404, description: 'Player not found' })
  async getPlayerStatistics(@Param('playerId') playerId: string) {
    return this.answerService.getPlayerStatistics(playerId);
  }

  @Get('game/:gameId/player/:playerId')
  @ApiResponse({
    status: 200,
    description: 'Returns a player\'s answers in a specific game',
  })
  @ApiResponse({ status: 404, description: 'Game or player not found' })
  async getGamePlayerAnswers(
    @Param('gameId') gameId: string,
    @Param('playerId') playerId: string,
  ) {
    return this.answerService.findByGameAndPlayer(gameId, playerId);
  }
}
