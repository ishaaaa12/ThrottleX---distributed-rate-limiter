import { IsString } from 'class-validator';

export class CheckRequestDto {
  @IsString()
  userId: string;

  @IsString()
  resource: string;
}