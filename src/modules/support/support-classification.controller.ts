import { Body, Controller, Post } from '@nestjs/common';
import { ClassifySupportDto } from './dto/classify-support.dto';
import { SupportClassificationService } from './support-classification.service';

@Controller('support')
export class SupportController {
  constructor(
    private readonly classificationService: SupportClassificationService,
  ) {}

  @Post('classify')
  classify(@Body() dto: ClassifySupportDto) {
    return this.classificationService.classify(dto.message);
  }
}