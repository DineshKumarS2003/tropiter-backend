const STATUS_MAP: Record<string, string> = {
  success: 'Success',
  pending: 'Pending',
  refunded: 'Refunded',
  failed: 'Failed',
};

export function normalizePaymentStatus(raw: unknown): string {
  if (raw === null || raw === undefined) {
    return 'Unknown';
  }
  const value = String(raw).trim();
  if (!value) {
    return 'Unknown';
  }
  const mapped = STATUS_MAP[value.toLowerCase()];
  if (mapped) {
    return mapped;
  }
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function parsePaymentAmount(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  if (typeof raw === 'string') {
    const parsed = Number.parseFloat(raw.trim());
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}
