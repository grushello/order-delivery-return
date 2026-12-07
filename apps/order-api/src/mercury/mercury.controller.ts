import { Controller, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { MercuryService } from './mercury.service.js';

const MAX_EVENT_BODY_BYTES = 16 * 1024 * 1024;

@Controller('api')
export class MercuryController {
  constructor(private readonly mercuryService: MercuryService) {}

  @Post('event')
  async handleEvent(
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const raw = await readRawRequestBody(req);
    await this.mercuryService.handleEvent(req, res, raw);
  }
}

async function readRawRequestBody(req: Request): Promise<Buffer> {
  if (Buffer.isBuffer(req.body)) {
    return req.body;
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > MAX_EVENT_BODY_BYTES) {
      break;
    }
    chunks.push(buf);
  }

  return Buffer.concat(chunks);
}
