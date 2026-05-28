import { WebSocketGateway, SubscribeMessage, MessageBody } from '@nestjs/websockets';
import { AnswerService } from './answer.service';
import { CreateAnswerDto } from './dto/create-answer.dto';
import { UpdateAnswerDto } from './dto/update-answer.dto';

@WebSocketGateway()
export class AnswerGateway {
  constructor(private readonly answerService: AnswerService) {}

  @SubscribeMessage('createAnswer')
  create(@MessageBody() createAnswerDto: CreateAnswerDto) {
    return this.answerService.create(createAnswerDto);
  }

  @SubscribeMessage('findAllAnswer')
  findAll() {
    return this.answerService.findAll();
  }

  @SubscribeMessage('findOneAnswer')
  findOne(@MessageBody() id: string) {
    return this.answerService.findOne(id);
  }

  @SubscribeMessage('updateAnswer')
  update(@MessageBody() updateAnswerDto: UpdateAnswerDto) {
    return this.answerService.update(updateAnswerDto.id, updateAnswerDto);
  }

  @SubscribeMessage('removeAnswer')
  remove(@MessageBody() id: string) {
    return this.answerService.remove(id);
  }
}
