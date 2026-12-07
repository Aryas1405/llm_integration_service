import { GoogleGenAI } from '@google/genai';
import { Injectable, InternalServerErrorException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class LlmService {
    private readonly ai : GoogleGenAI;
    private readonly model :string;
    constructor(private readonly configService: ConfigService) {
        const apiKey = this.configService.get<string>('GEMINI_API_KEY')
        if (!apiKey) {
            throw new Error('GEMINI_API_KEY is not defined in the environment variables');
        }
        this.ai = new GoogleGenAI({ apiKey });
        this.model = this.configService.get<string>('GEMINI_MODEL') || 'gemini-3.8-flash';
        console.log('Using Gemini model:', this.model);
    }
    
    async generateResponse(prompt: string): Promise<string> {
        try{
            const response = await this.ai.models.generateContent({
                model: this.model,
                contents: prompt
            });
            const text = response?.text || '';
            if(!text) {
                throw new InternalServerErrorException('LLM returned an empty response',);
            }
            return text;
        } catch (error) {
        if (error instanceof InternalServerErrorException) {
            throw error;
        }

        console.error('LLM request failed:', error);

        throw new ServiceUnavailableException(
            'Unable to generate AI response',
        );
        }
    }
}
