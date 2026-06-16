import { forwardRef, Module } from '@nestjs/common';
import { RedisService } from './redis.service';
import { ScheduleModule } from '@nestjs/schedule';
import { HashRingService } from './hash-ring.service';
import { DatabaseModule } from 'src/database/database.module';
import { LeaderElectionService } from 'src/leader-election/leader-election.service';
import { LeaderElectionModule } from 'src/leader-election/leader-election.module';

@Module({
  imports: [
    DatabaseModule,
    ScheduleModule.forRoot(),
    forwardRef(()=>LeaderElectionModule)
  ],
  providers: [RedisService, HashRingService],
  exports: [RedisService, HashRingService],
})
export class RedisModule {}