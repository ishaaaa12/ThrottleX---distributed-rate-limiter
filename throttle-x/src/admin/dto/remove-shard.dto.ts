import { IsString } from "class-validator";

export class RemoveShardDto {
    @IsString()
  nodeId: string;
}