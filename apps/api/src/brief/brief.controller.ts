import { Controller, Get, Query } from '@nestjs/common';
import { BriefQuery } from './brief.query';
import type { BriefResponse } from './brief.response';
import { BriefService } from './brief.service';

@Controller('brief')
export class BriefController {
  constructor(private readonly brief: BriefService) {}

  @Get()
  getBrief(@Query() { date }: BriefQuery): Promise<BriefResponse> {
    return this.brief.getBrief(date);
  }
}
