import { IsString, MinLength, MaxLength } from 'class-validator';

export class ClassifySupportDto {
  @IsString()
  @MinLength(5)
  @MaxLength(5000)
  message: string;
}