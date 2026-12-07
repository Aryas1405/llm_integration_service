
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class GenerateDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  prompt: string;
}
    