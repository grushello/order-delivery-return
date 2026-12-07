import { Global, Module } from '@nestjs/common';
import { MercuryController } from './mercury.controller.js';
import { MercuryService } from './mercury.service.js';

@Global()
@Module({
  controllers: [MercuryController],
  providers: [MercuryService],
  exports: [MercuryService],
})
export class MercuryModule {}
