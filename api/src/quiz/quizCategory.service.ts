import { Injectable } from '@nestjs/common';

@Injectable()
export class QuizCategoryService {
  constructor() {}

  create(data: any) {
    return 'create';
  }

  findAll() {
    return 'findAll';
  }

  findOne(id: string) {
    return 'findOne';
  }

  update(id: string, data: any) {
    return 'update';
  }

  remove(id: string) {
    return 'delete';
  }
}
