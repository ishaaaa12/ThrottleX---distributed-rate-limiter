import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { RateLimitRule } from './entity/rate-limit-rule.entity';
import { Repository } from 'typeorm';
import { RedisService } from 'src/redis/redis.service';
import { CreateRuleDto } from './dto/create-rule.dto';
import { UpdateRuleDto } from './dto/update-rule.dto';

@Injectable()
export class RuleService {
    constructor(
        private readonly redisService: RedisService,
        @InjectRepository(RateLimitRule)
        private readonly repo:
            Repository<RateLimitRule>,
    ) { }

    async getRule(
        resource: string,
    ) {
        const redis =
            this.redisService.getReadClient(
                'redis-a',
            );

        const cacheKey =
            `rule:${resource}`;

        const cached =
            await redis.get(cacheKey);

        if (cached) {
            return JSON.parse(cached);
        }

        const rule =
            await this.repo.findOne({
                where: {
                    resource,
                    isActive: true,
                },
            });

        if (!rule) {
            return null;
        }

        await redis.set(
            cacheKey,
            JSON.stringify(rule),
            'EX',
            3600,
        );

        return rule;
    }

    async create(
        dto: CreateRuleDto,
    ) {
        const rule =
            this.repo.create(dto);

        const saved =
            await this.repo.save(rule);

        await this.invalidateRule(
            saved.resource,
        );

        return saved;
    }

    async invalidateRule(
        resource: string,
    ) {
const redis =
    this.redisService.getWriteClient(
        'redis-a',
    );
        await redis.del(
            `rule:${resource}`,
        );
    }


    async update(
        resource: string,
        dto: UpdateRuleDto,
    ) {
        const rule =
            await this.repo.findOne({
                where: { resource },
            });

        if (!rule) {
            throw new NotFoundException(
                'Rule not found',
            );
        }

        Object.assign(rule, dto);

        const updated =
            await this.repo.save(rule);

        await this.invalidateRule(
            resource,
        );

        return updated;
    }

    async delete(
        resource: string,
    ) {
        const rule =
            await this.repo.findOne({
                where: { resource },
            });

        if (!rule) {
            throw new NotFoundException(
                'Rule not found',
            );
        }

        await this.repo.remove(rule);

        await this.invalidateRule(
            resource,
        );

        return {
            message:
                'Rule deleted successfully',
        };
    }
}