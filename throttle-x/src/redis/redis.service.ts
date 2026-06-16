import {
  Injectable,
  OnModuleInit,
  Inject,
  forwardRef,
} from '@nestjs/common';

import Redis from 'ioredis';
import { Cron } from '@nestjs/schedule';

import { RedisNodeInfo } from './interface/redis-node.info.inteface';
import { HashRingService } from './hash-ring.service';
import { LeaderElectionService } from 'src/leader-election/leader-election.service';

@Injectable()
export class RedisService
  implements OnModuleInit {
  private nodes =
    new Map<string, RedisNodeInfo>();

  constructor(
    private readonly hashRingService: HashRingService,
    @Inject(forwardRef(() => LeaderElectionService))
    private readonly leaderElectionService: LeaderElectionService,
  ) { }

  async onModuleInit() {
    const redisNodes = [
      {
        id: 'redis-a',
        primaryPort: 6379,
        replicaPort: 6385,
      },
      {
        id: 'redis-b',
        primaryPort: 6380,
        replicaPort: 6386,
      },
      {
        id: 'redis-c',
        primaryPort: 6381,
        replicaPort: 6387,
      },
    ];

    for (const node of redisNodes) {
      const primary =
        new Redis({
          host: 'localhost',
          port: node.primaryPort,
        });

      const replica =
        new Redis({
          host: 'localhost',
          port: node.replicaPort,
        });

      primary.on(
        'connect',
        () => {
          console.log(
            `✅ ${node.id} primary connected`,
          );
        },
      );

      replica.on(
        'connect',
        () => {
          console.log(
            `✅ ${node.id} replica connected`,
          );
        },
      );

      await primary.ping();
      await replica.ping();

      this.nodes.set(node.id, {
        id: node.id,

        primary,
        replica,

        primaryHealthy: true,
        replicaHealthy: true,

        failureCount: 0,
      });

      this.hashRingService.addNode(
        node.id,
      );
    }

    console.log(
      '✅ Redis Cluster Initialized',
    );
  }

  getWriteClient(
    nodeId: string,
  ): Redis {
    const node =
      this.nodes.get(nodeId);

    if (!node) {
      throw new Error(
        `Node ${nodeId} not found`,
      );
    }

    return node.primary;
  }

  getReadClient(
    nodeId: string,
  ): Redis {
    const node =
      this.nodes.get(nodeId);

    if (!node) {
      throw new Error(
        `Node ${nodeId} not found`,
      );
    }

    return node.replica;
  }

  getWriteClientForUser(
    userId: string,
  ): Redis {
    const nodeId =
      this.hashRingService.getNode(
        userId,
      );

    return this.getWriteClient(
      nodeId,
    );
  }

  getReadClientForUser(
    userId: string,
  ): Redis {
    const nodeId =
      this.hashRingService.getNode(
        userId,
      );

    return this.getReadClient(
      nodeId,
    );
  }

  getNodeIdForUser(
    userId: string,
  ): string {
    return this.hashRingService.getNode(
      userId,
    );
  }

  getHealthyNode(
    key: string,
  ): Redis {
    const nodeIds =
      this.hashRingService.getOrderedNodes(
        key,
      );

    for (const nodeId of nodeIds) {
      const node =
        this.nodes.get(nodeId);

      if (
        node?.primaryHealthy
      ) {
        return node.primary;
      }
    }

    throw new Error(
      'No healthy Redis nodes',
    );
  }

  getAllNodes() {
    return Array.from(
      this.nodes.values(),
    );
  }

  getShardStatus() {
    return Array.from(
      this.nodes.values(),
    ).map((node) => ({
      nodeId: node.id,
      primaryHealthy:
        node.primaryHealthy,
      replicaHealthy:
        node.replicaHealthy,
    }));
  }

  async addShard(
    nodeId: string,
    primaryPort: number,
    replicaPort: number,
  ) {

    if (
      !this.leaderElectionService
        .isCurrentLeader()
    ) {
      throw new Error(
        'Only leader can add shards',
      );
    }
    if (
      this.nodes.has(nodeId)
    ) {
      throw new Error(
        'Shard already exists',
      );
    }

    const primary =
      new Redis({
        host: 'localhost',
        port: primaryPort,
      });

    const replica =
      new Redis({
        host: 'localhost',
        port: replicaPort,
      });

    await primary.ping();
    await replica.ping();

    this.nodes.set(nodeId, {

      id: nodeId,

      primary,
      replica,

      primaryHealthy: true,
      replicaHealthy: true,

      failureCount: 0,

    });

    this.hashRingService.addNode(
      nodeId,
    );

    return {
      success: true,
      nodeId,
    };
  }

  async removeShard(
    nodeId: string,
  ) {

    if (
      !this.leaderElectionService
        .isCurrentLeader()
    ) {
      throw new Error(
        'Only leader can remove shards',
      );
    }
    const node =
      this.nodes.get(nodeId);

    if (!node) {
      throw new Error(
        'Shard not found',
      );
    }

    await node.primary.quit();
    await node.replica.quit();

    this.hashRingService.removeNode(
      nodeId,
    );

    this.nodes.delete(
      nodeId,
    );

    return {
      success: true,
      nodeId,
    };
  }

  @Cron('*/10 * * * * *')
  async checkHealth() {
    if (
      !this.leaderElectionService.isCurrentLeader()
    ) {
      return;
    }
    for (const node of this.nodes.values()) {

      try {
        await node.primary.ping();

        node.primaryHealthy = true;
        node.failureCount = 0;
      } catch {
        node.primaryHealthy = false;
        node.failureCount++;
      }

      try {
        await node.replica.ping();

        node.replicaHealthy = true;
      } catch {
        node.replicaHealthy = false;
      }

      if (
        !node.primaryHealthy &&
        node.replicaHealthy &&
        node.failureCount >= 3
      ) {
        await this.promoteReplica(
          node.id,
        );
      }
    }
  }


  private async promoteReplica(
    nodeId: string,
  ) {
    const node =
      this.nodes.get(nodeId);

    if (!node) {
      return;
    }

    console.log(
      `🚨 Promoting replica for ${nodeId}`,
    );

    node.primary =
      node.replica;

    node.primaryHealthy =
      true;

    node.failureCount = 0;

    await this.recordFailover(
      nodeId,
    );
  }

  private async recordFailover(
    nodeId: string,
  ) {
    const redis =
      this.getWriteClient(
        'redis-a',
      );

    const event = {
      timestamp:
        new Date().toISOString(),

      node: nodeId,

      event:
        'primary-promoted',
    };

    await redis.lpush(
      'metrics:failovers',
      JSON.stringify(event),
    );

    await redis.ltrim(
      'metrics:failovers',
      0,
      99,
    );
  }
}