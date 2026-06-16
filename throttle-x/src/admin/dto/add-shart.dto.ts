// add-shard.dto.ts

import { IsNumber, IsString } from "class-validator";

export class AddShardDto {
  @IsString()
  nodeId: string;

  @IsNumber()
  primaryPort: number;

  @IsNumber()
  replicaPort: number;
}