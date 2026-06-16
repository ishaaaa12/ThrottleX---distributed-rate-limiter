import { forwardRef, Module } from "@nestjs/common";
import { DatabaseModule } from "src/database/database.module";
import { RedisModule } from "src/redis/redis.module";
import { LeaderElectionService } from "./leader-election.service";
import { ScheduleModule } from "@nestjs/schedule";

@Module({
    imports: [DatabaseModule,ScheduleModule.forRoot(),forwardRef(()=>RedisModule)],
    providers: [ LeaderElectionService],
    exports: [LeaderElectionService],
})
export class LeaderElectionModule { }