import { HttpException, HttpStatus } from '@nestjs/common';

export function throwAuthError(
  statusCode: HttpStatus,
  error: string,
  message: string,
  extra: Record<string, unknown> = {},
): never {
  throw new HttpException(
    {
      statusCode,
      error,
      message,
      details: [],
      ...extra,
    },
    statusCode,
  );
}

export function parseExpiresInToSeconds(value: string): number {
  const trimmed = value.trim();
  const match = /^(\d+)([smhd])$/i.exec(trimmed);
  if (!match) {
    const asNumber = Number(trimmed);
    return Number.isFinite(asNumber) && asNumber > 0 ? asNumber : 3600;
  }
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  switch (unit) {
    case 's':
      return amount;
    case 'm':
      return amount * 60;
    case 'h':
      return amount * 60 * 60;
    case 'd':
      return amount * 60 * 60 * 24;
    default:
      return 3600;
  }
}
