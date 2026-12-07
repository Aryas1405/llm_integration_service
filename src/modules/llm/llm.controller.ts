import { Body, Controller, Post } from '@nestjs/common';
import { LlmService } from './llm.service';
import { GenerateDto } from './dto/generate.dto';

@Controller('llm')
export class LlmController {
    constructor(private readonly llmService: LlmService) {}

    @Post('generate')
    async generateResponse(@Body() body: GenerateDto): Promise<{}> {
        const response = await this.llmService.generateResponse(body.prompt);
        return {success: true, response};
    }
}
