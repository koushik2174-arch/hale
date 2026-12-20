import { Global, Module } from '@nestjs/common';
import { CLOCK } from '../application/clock';
import { SystemClock } from './system-clock';

/** Cross-cutting ports every module may inject (time today; ids, events later). */
@Global()
@Module({
  providers: [{ provide: CLOCK, useClass: SystemClock }],
  exports: [CLOCK],
})
export class CoreModule {}
