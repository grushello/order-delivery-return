import { HttpException } from '@nestjs/common';
import { AppException } from 'mercury-composable';
import { MercuryService } from './mercury.service.js';

describe('MercuryService', () => {
  let service: MercuryService;

  beforeEach(() => {
    service = new MercuryService();
  });

  afterEach(() => {
    service.onModuleDestroy();
  });

  it('registers composable routes and executes RPC calls via PostOffice', async () => {
    service.register('demo.echo', async (_headers, body) => ({
      received: body,
    }));

    expect(service.hasRoute('demo.echo')).toBe(true);
    expect(service.routes()).toEqual([
      { route: 'demo.echo', instances: 10, isPrivate: false },
    ]);

    const result = await service.request<{ received: { sku: string } }>(
      'demo.echo',
      { sku: 'SKU-1' },
    );
    expect(result).toEqual({ received: { sku: 'SKU-1' } });
  });

  it('maps Mercury AppException replies to Nest HttpException', async () => {
    service.register('demo.missing', async () => {
      throw new AppException(404, 'Item not found');
    });

    await expect(service.request('demo.missing')).rejects.toMatchObject({
      status: 404,
      message: 'Item not found',
    });
    await expect(service.request('demo.missing')).rejects.toBeInstanceOf(
      HttpException,
    );
  });
});
