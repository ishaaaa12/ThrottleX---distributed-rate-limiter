import { Module } from '@nestjs/common';

import { RateLimiterController } from './rate-limiter.controller';
// import { RateLimiterService } from './rate-limiter.service';

import { RedisModule } from '../redis/redis.module';
import { RuleController } from './rule.controller';
import { RuleService } from './rule.service';
import { DatabaseModule } from 'src/database/database.module';
import { RateLimitRule } from './entity/rate-limit-rule.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TokenBucketStrategy } from './strategy/token-bucket-strategy';
import { SlidingWindowStrategy } from './strategy/sliding-window.strategy';
import { MetricsModule } from 'src/metrics/metrics.module';
import { RateLimiterService } from './rate-limiter.service';

@Module({
  imports: [TypeOrmModule.forFeature([RateLimitRule]),DatabaseModule,RedisModule, MetricsModule],
  controllers: [RateLimiterController,
    RuleController
  ],
  providers: [
    RateLimiterService,
    RuleService,
    TokenBucketStrategy,
    SlidingWindowStrategy
  ],
  })
export class RateLimiterModule {}