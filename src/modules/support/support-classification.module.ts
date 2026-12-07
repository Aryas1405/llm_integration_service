import { Module } from '@nestjs/common';
import { SupportClassificationService } from './support-classification.service';
import { SupportController } from './support-classification.controller';
import { LlmModule } from '../llm/llm.module';

@Module({
  imports: [LlmModule],
  providers: [SupportClassificationService],
  controllers: [SupportController]
})
export class SupportModule {}
