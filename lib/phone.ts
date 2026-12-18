/** Korean mobile number, digits only. Mirrors be/src/users/dto/update-phone.dto.ts. */
export const PHONE_PATTERN = /^01[0-9]{8,9}$/;

/** Digits typed so far → "010-1234-5678" (also 10-digit "011-123-4567"). */
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  const middle = digits.length === 11 ? 4 : 3;
  return `${digits.slice(0, 3)}-${digits.slice(3, 3 + middle)}-${digits.slice(3 + middle)}`;
}

/** "01012345678" → "010-****-5678", for lists that should not show it all. */
export function maskPhone(digits: string): string {
  const formatted = formatPhone(digits);
  const parts = formatted.split("-");
  if (parts.length !== 3) return formatted;
  return `${parts[0]}-${"*".repeat(parts[1].length)}-${parts[2]}`;
}
