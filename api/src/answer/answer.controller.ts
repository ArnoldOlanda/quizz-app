import {
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AnswerService } from './answer.service';
import { Auth } from '../auth/decorators/auth.decorator';
import { User } from '../auth/decorators/user.decorator';

/** Largest page the personal history serves in one request. */
export const MAX_HISTORY_PAGE_SIZE = 50;

@ApiTags('answers')
@ApiBearerAuth()
@Auth()
@Controller('answers')
export class AnswerController {
  constructor(private readonly answerService: AnswerService) {}

  @Get('me/statistics')
  @ApiResponse({
    status: 200,
    description: 'Returns the statistics of the signed-in player across all games',
  })
  async getMyStatistics(@User('id') userId: string) {
    return this.answerService.getPlayerStatistics(userId);
  }

  @Get('me/games')
  @ApiResponse({
    status: 200,
    description: 'Returns the signed-in player\'s game history, newest first',
  })
  async getMyGames(
    @User('id') userId: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return this.answerService.getPlayerGames(
      userId,
      Math.max(1, page),
      Math.min(MAX_HISTORY_PAGE_SIZE, Math.max(1, limit)),
    );
  }

  @Get('game/:gameId')
  @ApiResponse({
    status: 200,
    description: 'Returns all answers for a game the user took part in',
  })
  @ApiResponse({ status: 403, description: 'The user did not take part' })
  @ApiResponse({ status: 404, description: 'Game not found' })
  async getGameAnswers(
    @Param('gameId') gameId: string,
    @User('id') userId: string,
  ) {
    await this.answerService.assertParticipant(gameId, userId);
    return this.answerService.findByGame(gameId);
  }

  @Get('game/:gameId/results')
  @ApiResponse({
    status: 200,
    description: 'Returns complete game results with player statistics',
  })
  @ApiResponse({ status: 403, description: 'The user did not take part' })
  @ApiResponse({ status: 404, description: 'Game not found' })
  async getGameResults(
    @Param('gameId') gameId: string,
    @User('id') userId: string,
  ) {
    await this.answerService.assertParticipant(gameId, userId);
    return this.answerService.getGameResults(gameId);
  }

  @Get('game/:gameId/player/:playerId')
  @ApiResponse({
    status: 200,
    description: 'Returns a player\'s answers in a game the user took part in',
  })
  @ApiResponse({ status: 403, description: 'The user did not take part' })
  @ApiResponse({ status: 404, description: 'Game not found' })
  async getGamePlayerAnswers(
    @Param('gameId') gameId: string,
    @Param('playerId') playerId: string,
    @User('id') userId: string,
  ) {
    await this.answerService.assertParticipant(gameId, userId);
    return this.answerService.findByGameAndPlayer(gameId, playerId);
  }
}
