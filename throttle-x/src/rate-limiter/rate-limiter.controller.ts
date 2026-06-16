import {
  Body,
  Controller,
  Post,
} from '@nestjs/common';

import { CheckRequestDto }
  from './dto/check-request.dto';
import { RateLimiterService } from './rate-limiter.service';

@Controller('rate-limiter')
export class RateLimiterController {
  constructor(
    private readonly rateLimiterService:
      RateLimiterService,
  ) { }

  @Post('check')
  async check(
    @Body()
    dto: CheckRequestDto,
  ) {
    return this.rateLimiterService.check(
      dto.userId,
      dto.resource,
    );
  }
}