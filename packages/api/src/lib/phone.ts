/**
 * Türkiye cep telefonlarını tek forma getirir: +90XXXXXXXXXX
 * Girdi örnekleri: 05551111111, 5551111111, 905551111111, +90 555 111 11 11
 */
export function normalizeTrPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('5')) {
    return `+90${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0') && digits[1] === '5') {
    return `+90${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith('90')) {
    return `+${digits}`;
  }
  return null;
}

export function phonesMatch(input: string, stored: string): boolean {
  const a = normalizeTrPhone(input);
  const b = normalizeTrPhone(stored);
  if (!a || !b) return false;
  return a === b;
}
