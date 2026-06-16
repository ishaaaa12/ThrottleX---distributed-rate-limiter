import { Injectable } from "@nestjs/common";
import { TokenBucketStrategy } from "./strategy/token-bucket-strategy";

@Injectable()
export class RateLimiterService {
    constructor(
        private readonly tokenBucket:
            TokenBucketStrategy,
    ) { }

    async check(
        userId: string,
        resource: string,
    ) {
        return this.tokenBucket.check(
            userId,
            resource,
        );
    }
}