/**
 * Strips internal placeholder sentinels (`UNSET:*`) and legacy random synthetic
 * 13-digit `+234` numbers so profile inputs remain empty until the user saves
 * an authentic phone number.
 */
export function sanitizeEditablePhone(phone?: string | null): string {
  if (!phone) return '';
  const trimmed = String(phone).trim();
  if (!trimmed || trimmed.startsWith('UNSET:')) return '';
  if (
    trimmed.startsWith('+234') &&
    trimmed.length === 14 &&
    trimmed !== '+2348000000001' &&
    !/^\+234(70|80|81|90|91)\d{8}$/.test(trimmed)
  ) {
    return '';
  }
  return trimmed;
}
