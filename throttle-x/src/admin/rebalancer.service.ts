import { Injectable } from '@nestjs/common';
import Redis from 'ioredis';

import { RedisService } from '../redis/redis.service';
import { HashRingService } from '../redis/hash-ring.service';
import { LeaderElectionService } from 'src/leader-election/leader-election.service';

@Injectable()
export class RebalancerService {
    constructor(
        private readonly redisService: RedisService,
        private readonly hashRing: HashRingService,
        private readonly leaderElectionService:LeaderElectionService
    ) { }

    async rebalance() {
        let keysScanned = 0;
        let keysMoved = 0;

        const startTime = Date.now();

        const nodeIds = this.hashRing.getAllNodes();

        if (
            !this.leaderElectionService
                .isCurrentLeader()
        ) {
            throw new Error(
                'Only leader can rebalance',
            );
        }

        for (const nodeId of nodeIds) {
            const source =
                this.redisService.getWriteClient(
                    nodeId,
                );

            const keys = await this.scanKeys(source);

            keysScanned += keys.length;

            for (const key of keys) {

                if (key.startsWith('metrics:')) {
                    continue;
                }
                const userId = this.extractUserId(key);

                if (!userId) {
                    continue;
                }

                const correctNode = this.hashRing.getNode(userId);

                if (correctNode === nodeId) {
                    continue;
                }

                const target =
                    this.redisService.getWriteClient(
                        correctNode!,
                    );

                await this.migrateKey(key, source, target);

                keysMoved++;
            }
        }

        const durationMs = Date.now() - startTime;

        const rebalanceEvent = {
            timestamp: new Date().toISOString(),

            keysScanned,

            keysMoved,

            durationMs,
        };
        const metricsRedis =
            this.redisService.getWriteClient(
                'redis-a',
            );

        await metricsRedis.lpush(
            'metrics:rebalance-history',
            JSON.stringify(rebalanceEvent,),
        );

        await metricsRedis.ltrim(
            'metrics:rebalance-history',
            0,
            99,
        );

        return rebalanceEvent;
    }

    private extractUserId(
        key: string,
    ): string | null {
        const parts = key.split(':');

        if (parts.length >= 2) {
            return parts[1];
        }

        return null;
    }

    private async scanKeys(
        redis: Redis,
    ) {
        let cursor = '0';

        const keys: string[] = [];

        do {
            const result =
                await redis.scan(
                    cursor,
                    'MATCH',
                    '*',
                    'COUNT',
                    100,
                );

            cursor = result[0];

            keys.push(...result[1]);
        } while (
            cursor !== '0'
        );

        return keys;
    }

    private async migrateKey(
        key: string,
        source: Redis,
        target: Redis,
    ) {
        const dump = await source.dump(key);

        if (!dump) {
            return;
        }

        const ttl = await source.pttl(key,);

        await target.restore(
            key,
            ttl > 0
                ? ttl
                : 0,
            dump,
            'REPLACE',
        );

        await source.del(key);
    }

    async drainShard(
        nodeId: string,
    ) {
        const source =
            this.redisService.getWriteClient(
                nodeId,
            );

        const keys = await this.scanKeys(source);

        let moved = 0;

        for (const key of keys) {

            if (key.startsWith('metrics:')) {
                continue;
            }

            const userId = this.extractUserId(key);

            if (!userId) {
                continue;
            }

            const targetNode = this.hashRing.getNode(userId);

            if (targetNode === nodeId) {
                continue;
            }

            const target =
                this.redisService.getWriteClient(
                    targetNode!,
                );
            await this.migrateKey(key, source, target);

            moved++;
        }

        return {
            moved,
        };
    }
}