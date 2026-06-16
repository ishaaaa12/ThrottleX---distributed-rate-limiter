import { Injectable, Inject, forwardRef } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { RedisService } from "src/redis/redis.service";

@Injectable()
export class LeaderElectionService {
    private isLeader = false;
    private readonly instanceId =
        process.env.INSTANCE_ID ??
        'node-1';
    constructor(
        @Inject(forwardRef(() => RedisService))
        private readonly redisService: RedisService,
    ) { }

    @Cron('*/10 * * * * *')
    async tryBecomeLeader() {
        const redis =
            this.redisService.getWriteClient(
                'redis-a',
            );

        const result =
            await redis.set(
                'throttlex:leader',
                this.instanceId,
                'EX',
                30,
                'NX',
            );

        if (
            result === 'OK' &&
            !this.isLeader
        ) {
            await this.recordLeadershipEvent(
                'became-leader',
            );

            this.isLeader = true;
        }
        else if (
            result !== 'OK'
        ) {
            this.isLeader = false;
        }
    }

    @Cron('*/5 * * * * *')
    async renewLeadership() {
        if (!this.isLeader) {
            return;
        }

        const redis =
            this.redisService
                .getWriteClient('redis-a');

        await redis.expire(
            'throttlex:leader',
            30,
        );
    }

    isCurrentLeader() {
        return this.isLeader;
    }

    async getLeader() {
        const redis =
            this.redisService.getWriteClient(
                'redis-a',
            );

        return redis.get(
            'throttlex:leader',
        );
    }

    private async recordLeadershipEvent(
        event: string,
    ) {
        const redis =
            this.redisService.getWriteClient(
                'redis-a',
            );

        const payload = {
            timestamp:
                new Date().toISOString(),

            node:
                this.instanceId,

            event,
        };

        await redis.lpush(
            'metrics:leadership-events',
            JSON.stringify(payload),
        );

        await redis.ltrim(
            'metrics:leadership-events',
            0,
            99,
        );
    }
}