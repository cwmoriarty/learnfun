/**
 * Grown-up 7-Digit Family Passcode utilities (`200-0000` through `999-9999`).
 *
 * Range `2,000,000..9,999,999` gives 8,000,000 unique family passcodes with no
 * leading 0 or 1 and is completely disjoint from legacy per-child picture numbers
 * (`000-0000`..`104-8575`).
 */

export const FAMILY_PASSCODE_MIN = 2_000_000;
export const FAMILY_PASSCODE_MAX = 9_999_999;
export const LEGACY_CHILD_NUMBER_MAX = 1_048_575;

export function normalizeFamilyPasscode(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 7);
}

export function formatFamilyPasscode(raw: string): string {
  const digits = normalizeFamilyPasscode(raw);
  if (digits.length <= 3) return digits;
  return `${digits.slice(0, 3)}-${digits.slice(3)}`;
}

export function isValidFamilyPasscodeFormat(raw: string): boolean {
  const digits = normalizeFamilyPasscode(raw);
  if (digits.length !== 7) return false;
  const num = Number(digits);
  return Number.isInteger(num) && num >= FAMILY_PASSCODE_MIN && num <= FAMILY_PASSCODE_MAX;
}

export function isLegacyChildNumberRange(raw: string): boolean {
  const digits = normalizeFamilyPasscode(raw);
  if (digits.length !== 7) return false;
  const num = Number(digits);
  return Number.isInteger(num) && num >= 0 && num <= LEGACY_CHILD_NUMBER_MAX;
}
