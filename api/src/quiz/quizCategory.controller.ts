import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Auth } from '../auth/decorators/auth.decorator';
import { Role } from '../auth/enums/validRoles.enum';
import { QuizCategoryService } from './quizCategory.service';
import { CreateQuizCategoryDto } from './dto/createQuizCategory.dto';
import { UpdateQuizCategoryDto } from './dto/updateQuizCategory.dto';

@ApiBearerAuth()
@Auth()
@Controller('quiz-category')
export class QuizCategoryController {
  constructor(private readonly quizCategoryService: QuizCategoryService) {}

  @Auth({ roles: [Role.ADMIN] })
  @Post()
  create(@Body() createQuizCategoryDto: CreateQuizCategoryDto) {
    return this.quizCategoryService.create(createQuizCategoryDto);
  }

  @Get()
  findAll() {
    return this.quizCategoryService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.quizCategoryService.findOne(id);
  }

  @Auth({ roles: [Role.ADMIN] })
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateQuizCategoryDto: UpdateQuizCategoryDto,
  ) {
    return this.quizCategoryService.update(id, updateQuizCategoryDto);
  }

  @Auth({ roles: [Role.ADMIN] })
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.quizCategoryService.remove(id);
  }
}
