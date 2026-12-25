import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { BriefController } from './brief/brief.controller';
import { BriefRepository } from './brief/brief.repository';
import { BriefService } from './brief/brief.service';
import { DatabaseModule } from './database/database.module';
import { InstrumentsController } from './instruments/instruments.controller';
import { InstrumentsService } from './instruments/instruments.service';
import { createValidationPipe } from './validation/validation.pipe';
import { WatchlistController } from './watchlist/watchlist.controller';
import { WatchlistService } from './watchlist/watchlist.service';

@Module({
  imports: [DatabaseModule],
  controllers: [InstrumentsController, WatchlistController, BriefController],
  providers: [
    InstrumentsService,
    WatchlistService,
    BriefService,
    BriefRepository,
    { provide: APP_PIPE, useFactory: createValidationPipe },
  ],
})
export class AppModule {}
