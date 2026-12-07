import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { MercuryModule } from './mercury/mercury.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { ProductsModule } from './products/products.module.js';

import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';

@Module({
  imports: [
  ConfigModule.forRoot({isGlobal: true}),
  MongooseModule.forRoot(process.env.MONGODB_URI!),
  MercuryModule,
  ProductsModule,
  OrdersModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
