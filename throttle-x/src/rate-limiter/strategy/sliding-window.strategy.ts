import { NotFoundException } from "@nestjs/common";
import { RedisService } from "src/redis/redis.service";
import { RateLimiterStrategy } from "../rate-limiter-strategy.interface";
import { RuleService } from "../rule.service";
import * as fs from 'fs';
import * as path from 'path';

export class SlidingWindowStrategy
  implements RateLimiterStrategy {

  private readonly luaScript =
    fs.readFileSync(
      path.join(
        process.cwd(),
        'src',
        'rate-limiter',
        'scripts',
        'sliding-window.lua',
      ),
      'utf8',
    );

  constructor(
    private readonly redisService: RedisService,
    private readonly ruleService: RuleService
  ) { }

  async check(
    userId: string,
    resource: string,
  ) {
    const rule =
      await this.ruleService.getRule(resource);
    if (!rule) {
      throw new NotFoundException(
        `Rate limit rule for resource "${resource}" not found`,
      );
    }
    const limit =
      rule.limitCount;

    const redis =
      this.redisService.getWriteClientForUser(userId);

    const now =
      Date.now();

    const windowSize =
      60 * 1000;

    const windowStart =
      now - windowSize;

    const key =
      `rate:${userId}:${resource}`;

    const member =
      `${now}:${crypto.randomUUID()}`;

    const count =
      (await redis.eval(
        this.luaScript,
        1,
        key,
        now,
        windowStart,
        member,
        60,
      )) as number;

    return {
      allowed:
        count < limit,

      remaining:
        Math.max(
          0,
          limit - count,
        ),
    };
  }
}