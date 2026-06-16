import Redis from "ioredis";

export interface RedisNodeInfo {
   id: string;

  primary: Redis;
  replica: Redis;

  primaryHealthy: boolean;
  replicaHealthy: boolean;

  failureCount: number;
}