import { Module } from "@nestjs/common";
import { AdminService } from "./admin.service";
import { RebalancerService } from "./rebalancer.service";
import { AdminController } from "./admin.controller";
import { RedisModule } from "src/redis/redis.module";
import { DatabaseModule } from "src/database/database.module";
import { LeaderElectionModule } from "src/leader-election/leader-election.module";

@Module({
    imports: [
        DatabaseModule,
        RedisModule,
        LeaderElectionModule
    ],
    providers: [
        AdminService,
        RebalancerService,
        
    ],
    controllers: [
        AdminController,
    ],
})
export class AdminModule { }