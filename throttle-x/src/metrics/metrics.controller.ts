import {
    Controller,
    Get,
    Param,
} from '@nestjs/common';

import { MetricsService } from './metrics.service';

@Controller('metrics')
export class MetricsController {
    constructor(
        private readonly metricsService: MetricsService,
    ) { }

    @Get()
    getOverview() {
        return this.metricsService.getOverview();
    }

    @Get('users/:userId')
    getUserMetrics(@Param('userId') userId: string,) {
        return this.metricsService.getUserMetrics(userId);
    }

    @Get('resources/:resource')
    getResourceMetrics(@Param('resource') resource: string,) {
        return this.metricsService.getResourceMetrics(resource);
    }

    @Get('top-users')
    getTopUsers() {
        return this.metricsService.getTopUsers();
    }

    @Get('top-resources')
    getTopResources() {
        return this.metricsService.getTopResources();
    }

    @Get('shards')
    getShardMetrics() {
        return this.metricsService.getShardMetrics();
    }

    @Get('rebalance-history')
    getRebalanceHistory() {
        return this.metricsService.getRebalanceHistory();
    }

    @Get('shard-removals')
    getShardRemovalHistory() {
        return this.metricsService.getShardRemovalHistory();
    }

    @Get('failovers')
    getFailovers() {
        return this.metricsService
            .getFailovers();
    }

    @Get('leadership-history')
    getLeadershipHistory() {
        return this.metricsService
            .getLeadershipHistory();
    }
}