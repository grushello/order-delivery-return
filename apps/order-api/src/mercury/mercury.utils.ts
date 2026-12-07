import { HttpException } from '@nestjs/common';
import { AppException } from 'mercury-composable';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isCastError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    error.name === 'CastError'
  );
}

export function extractIdHeaderOrBody(
  headers: Record<string, string>,
  body: unknown,
  entityName: string,
): string {
  const fromHeader = headers.id?.trim();
  if (fromHeader) {
    return fromHeader;
  }
  if (isRecord(body) && typeof body.id === 'string' && body.id.trim()) {
    return body.id.trim();
  }
  throw new AppException(400, `Missing ${entityName} id`);
}

export async function runAsMercury<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof AppException) {
      throw error;
    }
    if (error instanceof HttpException) {
      throw new AppException(error.getStatus(), error.message);
    }
    throw error;
  }
}
