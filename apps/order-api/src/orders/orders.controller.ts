import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { MercuryService } from '../mercury/mercury.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { OrderResponseDto } from './dto/order-response.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';
import { ORDER_ROUTES } from './orders.functions.js';

@Controller('orders')
export class OrdersController {
  constructor(private readonly mercuryService: MercuryService) {}

  @Get()
  findAll() {
    return this.mercuryService.request<OrderResponseDto[]>(ORDER_ROUTES.LIST);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.mercuryService.request<OrderResponseDto>(
      ORDER_ROUTES.GET,
      undefined,
      { headers: { id } },
    );
  }

  @Post()
  create(@Body() createOrderDto: CreateOrderDto) {
    return this.mercuryService.request<OrderResponseDto>(
      ORDER_ROUTES.CREATE,
      createOrderDto,
    );
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() updateOrderStatusDto: UpdateOrderStatusDto,
  ) {
    return this.mercuryService.request<OrderResponseDto>(
      ORDER_ROUTES.UPDATE_STATUS,
      updateOrderStatusDto,
      { headers: { id } },
    );
  }
}
