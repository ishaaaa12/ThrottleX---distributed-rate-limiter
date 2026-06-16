import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class MetricsService {
  constructor(
    private readonly redisService: RedisService,
  ) {}

  async record(
    userId: string,
    resource: string,
    allowed: boolean,
  ) {
    const redis =
      this.redisService.getWriteClientForUser(
        userId,
      );

    const pipeline =
      redis.pipeline();

    if (allowed) {
      pipeline.incr(
        'metrics:allowed',
      );
    } else {
      pipeline.incr(
        'metrics:blocked',
      );
    }

    pipeline.incr(
      `metrics:user:${userId}`,
    );

    pipeline.incr(
      `metrics:resource:${resource}`,
    );

    pipeline.zincrby(
      'metrics:top-users',
      1,
      userId,
    );

    pipeline.zincrby(
      'metrics:top-resources',
      1,
      resource,
    );

    const nodeId =
      this.redisService.getNodeIdForUser(
        userId,
      );

    pipeline.incr(
      `metrics:shard:${nodeId}`,
    );

    await pipeline.exec();
  }

  async getOverview() {
    const nodes =
      this.redisService.getAllNodes();

    let allowed = 0;
    let blocked = 0;

    for (const node of nodes) {
      const redis =
        node.replica;

      const [
        shardAllowed,
        shardBlocked,
      ] = await Promise.all([
        redis.get(
          'metrics:allowed',
        ),
        redis.get(
          'metrics:blocked',
        ),
      ]);

      allowed += Number(
        shardAllowed || 0,
      );

      blocked += Number(
        shardBlocked || 0,
      );
    }

    return {
      allowed,
      blocked,
    };
  }

  async getUserMetrics(
    userId: string,
  ) {
    const redis =
      this.redisService.getReadClientForUser(
        userId,
      );

    const requests =
      await redis.get(
        `metrics:user:${userId}`,
      );

    return {
      userId,
      requests: Number(
        requests || 0,
      ),
    };
  }

  async getResourceMetrics(
    resource: string,
  ) {
    const nodes =
      this.redisService.getAllNodes();

    let totalRequests = 0;

    for (const node of nodes) {
      const redis =
        node.replica;

      const count =
        await redis.get(
          `metrics:resource:${resource}`,
        );

      totalRequests += Number(
        count || 0,
      );
    }

    return {
      resource,
      requests: totalRequests,
    };
  }

  async getTopUsers() {
    const nodes =
      this.redisService.getAllNodes();

    const userMap =
      new Map<string, number>();

    for (const node of nodes) {
      const redis =
        node.replica;

      const result =
        await redis.zrevrange(
          'metrics:top-users',
          0,
          99,
          'WITHSCORES',
        );

      for (
        let i = 0;
        i < result.length;
        i += 2
      ) {
        const userId =
          result[i];

        const score =
          Number(
            result[i + 1],
          );

        userMap.set(
          userId,
          (userMap.get(userId) || 0) +
            score,
        );
      }
    }

    return Array.from(
      userMap.entries(),
    )
      .map(
        ([userId, requests]) => ({
          userId,
          requests,
        }),
      )
      .sort(
        (a, b) =>
          b.requests -
          a.requests,
      )
      .slice(0, 10);
  }

  async getTopResources() {
    const nodes =
      this.redisService.getAllNodes();

    const resourceMap =
      new Map<string, number>();

    for (const node of nodes) {
      const redis =
        node.replica;

      const result =
        await redis.zrevrange(
          'metrics:top-resources',
          0,
          99,
          'WITHSCORES',
        );

      for (
        let i = 0;
        i < result.length;
        i += 2
      ) {
        const resource =
          result[i];

        const score =
          Number(
            result[i + 1],
          );

        resourceMap.set(
          resource,
          (resourceMap.get(resource) || 0) +
            score,
        );
      }
    }

    return Array.from(
      resourceMap.entries(),
    )
      .map(
        ([resource, requests]) => ({
          resource,
          requests,
        }),
      )
      .sort(
        (a, b) =>
          b.requests -
          a.requests,
      )
      .slice(0, 10);
  }

  async getShardMetrics() {
    const nodes =
      this.redisService.getAllNodes();

    const shardMap =
      new Map<string, number>();

    for (const node of nodes) {
      const redis =
        node.replica;

      const keys =
        await redis.keys(
          'metrics:shard:*',
        );

      for (const key of keys) {
        const value =
          Number(
            await redis.get(
              key,
            ),
          );

        const shardId =
          key.replace(
            'metrics:shard:',
            '',
          );

        shardMap.set(
          shardId,
          (shardMap.get(shardId) || 0) +
            value,
        );
      }
    }

    return Object.fromEntries(
      shardMap,
    );
  }

  async getRebalanceHistory() {
    const redis =
      this.redisService.getReadClient(
        'redis-a',
      );

    const history =
      await redis.lrange(
        'metrics:rebalance-history',
        0,
        99,
      );

    return history.map(
      (entry) =>
        JSON.parse(entry),
    );
  }

  async getShardRemovalHistory() {
    const redis =
      this.redisService.getReadClient(
        'redis-a',
      );

    const history =
      await redis.lrange(
        'metrics:shard-removals',
        0,
        99,
      );

    return history.map(
      (entry) =>
        JSON.parse(entry),
    );
  }

  async getFailovers() {
  const redis =
    this.redisService.getReadClient(
      'redis-a',
    );

  const history =
    await redis.lrange(
      'metrics:failovers',
      0,
      99,
    );

  return history.map(
    (entry) =>
      JSON.parse(entry),
  );
}

async getLeadershipHistory() {
  const redis =
    this.redisService.getReadClient(
      'redis-a',
    );

  const history =
    await redis.lrange(
      'metrics:leadership-events',
      0,
      99,
    );

  return history.map(
    (entry) =>
      JSON.parse(entry),
  );
}
}