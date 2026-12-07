import {
  HttpException,
  HttpStatus,
  Injectable,
  OnModuleDestroy,
} from '@nestjs/common';
import {
  CallOptions,
  EventApiServer,
  EventEnvelope,
  FunctionRegistry,
  Handler,
  PostOffice,
  ServiceDef,
} from 'mercury-composable';
import type { IncomingMessage, ServerResponse } from 'node:http';

export interface RegisterRouteOptions {
  instances?: number;
  isPrivate?: boolean;
  interceptor?: boolean;
}

@Injectable()
export class MercuryService implements OnModuleDestroy {
  private readonly registry = new FunctionRegistry();
  private readonly postOffice = new PostOffice(undefined, {}, this.registry);
  private readonly eventApiServer = new EventApiServer(this.registry);

  register(
    route: string,
    handler: Handler,
    options?: RegisterRouteOptions,
  ): ServiceDef {
    return this.registry.register(route, handler, options);
  }

  hasRoute(route: string): boolean {
    return this.registry.exists(route);
  }

  routes(): Array<{ route: string; instances: number; isPrivate: boolean }> {
    return this.registry.routes().map((service) => ({
      route: service.route,
      instances: service.instances,
      isPrivate: service.isPrivate,
    }));
  }

  async request<T = unknown>(
    route: string,
    body?: unknown,
    options?: CallOptions,
  ): Promise<T> {
    const reply = await this.postOffice.request(route, body, options);

    if (reply.hasError()) {
      const status = reply.getStatus() || HttpStatus.INTERNAL_SERVER_ERROR;
      const message =
        typeof reply.body === 'string'
          ? reply.body
          : 'Composable function execution failed';
      throw new HttpException(message, status);
    }

    return reply.body as T;
  }

  async send(
    route: string,
    body?: unknown,
    options?: CallOptions,
  ): Promise<EventEnvelope> {
    return this.postOffice.send(route, body, options);
  }

  async handleEvent(
    req: IncomingMessage,
    res: ServerResponse,
    raw: Buffer,
  ): Promise<void> {
    await this.eventApiServer.handleEvent(req, res, raw);
  }

  onModuleDestroy(): void {
    this.registry.bus.close();
  }
}
