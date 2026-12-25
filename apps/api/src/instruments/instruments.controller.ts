import { Controller, Get } from '@nestjs/common';
import type { Stock } from '../brief/engine/types';
import { InstrumentsService } from './instruments.service';

@Controller('instruments')
export class InstrumentsController {
  constructor(private readonly instruments: InstrumentsService) {}

  @Get()
  findAll(): Promise<Stock[]> {
    return this.instruments.findAll();
  }
}
