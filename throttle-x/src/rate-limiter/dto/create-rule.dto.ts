import { IsNumber, IsString } from "class-validator";

export class CreateRuleDto {
    @IsString()
  resource: string;

  @IsNumber()
  limitCount: number;

  @IsNumber()
  windowSeconds: number;
}