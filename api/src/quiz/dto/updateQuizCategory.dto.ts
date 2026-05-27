import { PartialType } from "@nestjs/mapped-types";
import { CreateQuizCategoryDto } from "./createQuizCategory.dto";

export class UpdateQuizCategoryDto extends PartialType(CreateQuizCategoryDto) {}