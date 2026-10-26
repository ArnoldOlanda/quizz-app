import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { DeepSeekProvider } from './providers/deepseek.provider';
import { MiniMaxProvider } from './providers/minimax.provider';

@Module({
  imports: [HttpModule],
  controllers: [AiController],
  providers: [AiService, DeepSeekProvider, MiniMaxProvider],
  exports: [AiService],
})
export class AiModule {}
