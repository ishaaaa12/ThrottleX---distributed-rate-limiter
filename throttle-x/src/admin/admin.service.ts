import { Injectable } from "@nestjs/common";
import { RedisService } from "../redis/redis.service";
import { RebalancerService } from "./rebalancer.service";
import { HashRingService } from "src/redis/hash-ring.service";
import { LeaderElectionService } from "src/leader-election/leader-election.service";

@Injectable()
export class AdminService {
    constructor(
        private readonly redisService: RedisService,
        private readonly rebalancer: RebalancerService,
        private readonly hashRingService: HashRingService,
        private readonly leaderElectionService: LeaderElectionService
    ) { }

    async addShard(
        nodeId: string,
        primaryPort: number,
        replicaPort: number,
    ) {
        return this.redisService.addShard(
            nodeId,
            primaryPort,
            replicaPort,
        );
    }

    async rebalance() {
        return this.rebalancer.rebalance();
    }

    getShards() {
        return this.redisService.getShardStatus();
    }

    async removeShard(
        nodeId: string,
    ) {
        if (this.hashRingService.getAllNodes().length <= 1) {
            throw new Error('Cannot remove final shard');
        }
        const startTime = Date.now();
        this.hashRingService.removeNode(nodeId);

        const result = await this.rebalancer.drainShard(nodeId);

        const removalEvent = {
            timestamp: new Date().toISOString(),

            removedShard: nodeId,

            keysMoved: result.moved,

            remainingShards: this.hashRingService.getAllNodes(),

            durationMs: Date.now() - startTime,
        };
        const metricsRedis =
            this.redisService.getWriteClient(
                'redis-a',
            );
        await metricsRedis.lpush(
            'metrics:shard-removals',
            JSON.stringify(removalEvent),
        );
        await metricsRedis.ltrim(
            'metrics:shard-removals',
            0,
            99,
        );

        await this.redisService.removeShard(nodeId);

        return removalEvent;
    }

    getDistribution(
        totalUsers = 10000,
    ) {
        const counts =
            new Map<
                string,
                number
            >();

        for (
            let i = 0;
            i < totalUsers;
            i++
        ) {
            const userId =
                `user-${i}`;

            const node =
                this.hashRingService.getNode(
                    userId,
                );

            counts.set(
                node!,
                (counts.get(node!) || 0) +
                1,
            );
        }

        return Object.fromEntries(
            counts,
        );
    }

    async getLeaderInfo() {
  const leader =
    await this.leaderElectionService.getLeader();

  return {
    leader,
    isCurrentLeader:
      this.leaderElectionService.isCurrentLeader(),
  };
}
}