import { Module } from '@nestjs/common';

import { MetricsService } from './metrics.service';
import { MetricsController } from './metrics.controller';

import { RedisModule } from '../redis/redis.module';
import { DatabaseModule } from 'src/database/database.module';
import { LeaderElectionModule } from 'src/leader-election/leader-election.module';

@Module({
    imports: [DatabaseModule, RedisModule, LeaderElectionModule],
    providers: [MetricsService],
    controllers: [MetricsController],
    exports: [MetricsService],
})
export class MetricsModule { }