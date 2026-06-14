// lib/formatters.ts

/**
 * Format raw numbers as BDT Currency (৳)
 */
export function formatCurrency(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null) return '৳0.00';
  const val = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(val)) return '৳0.00';
  return `৳${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Format standard ISO dates into readable timestamps
 */
export function formatDateTime(dateStr: string | undefined | null): string {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr || '';
  }
}

/**
 * Compile flat address draft into a clean string
 */
export function formatAddress(address: {
  address_line_1?: string;
  city?: string;
  district?: string;
  division?: string;
  postal_code?: string;
} | undefined | null): string {
  if (!address) return 'No address provided';
  const parts = [
    address.address_line_1,
    address.city,
    address.district,
    address.division,
    address.postal_code ? `PIN: ${address.postal_code}` : null
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'No address details';
}

/**
 * Display clean phone format
 */
export function formatPhone(phone: string | undefined | null): string {
  if (!phone) return '—';
  // simple visual cleaning
  return phone.trim();
}
