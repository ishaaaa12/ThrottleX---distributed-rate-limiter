export interface RateLimiterStrategy {
  check(
    userId: string,
    resource: string,
  ): Promise<{
    allowed: boolean;
    remaining: number;
  }>;
}