import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { RedisService } from 'src/redis/redis.service';
import { RateLimiterStrategy } from '../rate-limiter-strategy.interface';
import { MetricsService } from 'src/metrics/metrics.service';

@Injectable()
export class TokenBucketStrategy
    implements RateLimiterStrategy {
    constructor(
        private readonly redisService:
            RedisService,
        private readonly metricsService:
            MetricsService,
    ) { }

    private readonly script =
        fs.readFileSync(
            path.join(
                process.cwd(),
                'src',
                'rate-limiter',
                'scripts',
                'token-bucket.lua',
            ),
            'utf8',
        );

    async check(
        userId: string,
        resource: string,
    ) {
        const redis =
            this.redisService.getWriteClientForUser(userId);

        const key =
            `bucket:${userId}:${resource}`;

        const capacity = 100;

        const refillRate =
            100 / 60;

        const result =
            (await redis.eval(
                this.script,
                1,
                key,
                capacity,
                refillRate,
                Math.floor(
                    Date.now() / 1000,
                ),
                1,
            )) as [number, number];
        const allowed =
            result[0] === 1;

        await this.metricsService.record(
            userId,
            resource,
            allowed,
        );

        return {
            allowed,

            remaining:
                Math.floor(
                    result[1],
                ),
        };
    }
}