import { Controller, Post, Body, Get } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AddShardDto } from './dto/add-shart.dto';
import { RemoveShardDto } from './dto/remove-shard.dto';

@Controller('admin')
export class AdminController {
    constructor(
        private readonly adminService: AdminService,
    ) { }

    @Post('shards/add')
    addShard(
        @Body()
        dto: AddShardDto,
    ) {
        return this.adminService
            .addShard(
                dto.nodeId,
                dto.primaryPort,
                dto.replicaPort,
            );
    }

    @Post('shards/rebalance')
    rebalance() {
        return this.adminService.rebalance();
    }

    @Get('shards')
    getShards() {
        return this.adminService.getShards();
    }

    @Post('shards/remove')
    removeShard(@Body() dto: RemoveShardDto) {
        return this.adminService.removeShard(dto.nodeId);
    }

    @Get('shards/distribution')
    distribution() {
        return this.adminService.getDistribution();
    }

    @Get('leader')
    getLeader() {
        return this.adminService.getLeaderInfo();
    }
}