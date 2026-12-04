const TRUE_VALUES = new Set(['1', 'true', 'yes', 'on']);

export function isEceEnabled(): boolean {
  const raw = process.env.ENABLE_ECE;
  if (!raw) return false;
  return TRUE_VALUES.has(raw.trim().toLowerCase());
}
