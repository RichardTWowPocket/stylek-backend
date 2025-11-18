/**
 * Convert rupiah to smallest unit (cents/sen)
 * In Indonesia, we use rupiah directly (no cents)
 * So this is mainly for consistency
 */
export function toMoney(amount: number): number {
  return Math.round(amount);
}

/**
 * Convert from smallest unit to rupiah
 */
export function fromMoney(amount: number): number {
  return amount;
}

/**
 * Format rupiah for display
 */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
}


