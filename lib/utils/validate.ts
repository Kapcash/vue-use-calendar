/** Numeric option validation: bad values are clamped, and warned about outside production. */

const LOG_PREFIX = '[vue-use-calendar]';

// Declared locally rather than pulling in @types/node: the library has no Node dependency,
// and bundlers replace `process.env.NODE_ENV` at build time.
declare const process: { env: Record<string, string | undefined> };

/** True unless built for production. Keep the bare `process.env.NODE_ENV` literal: bundlers
 *  replace exactly that, and a `typeof process` guard would survive the build. */
export function isDev(): boolean {
  try {
    return process.env.NODE_ENV !== 'production';
  } catch {
    return true;
  }
}

/** Report a corrected option value. Silent in production builds. */
export function warnCorrected({ option, received, used, expected }: { option: string; received: unknown; used: unknown; expected: string }): void {
  if (!isDev()) { return; }
  console.warn(`${LOG_PREFIX} \`${option}\` expects ${expected}, received ${String(received)}. Using ${String(used)} instead.`);
}

/** Report a misuse that cannot be corrected automatically. Silent in production builds. */
export function warnDev(message: string): void {
  if (!isDev()) { return; }
  console.warn(`${LOG_PREFIX} ${message}`);
}

interface IntRule {
  /** The option's public name, for the warning. */
  option: string;
  /** Used when the value is not a finite number, or falls below `min`. */
  fallback: number;
  min?: number;
  max?: number;
  /** Clamp a value below `min` up to `min` instead of falling back. */
  clampBelow?: boolean;
}

/** Floor to an integer in `[min, max]`; non-finite, or below `min` unless `clampBelow`, gives
 *  `fallback`. `undefined` means "not set" and returns `fallback` silently; other fixes warn. */
export function normalizeInt(
  value: number | undefined,
  { option, fallback, min = -Infinity, max = Infinity, clampBelow = false }: IntRule,
): number {
  if (value === undefined) { return fallback; }

  const floored = Math.floor(value);
  let normalized: number;
  if (!Number.isFinite(floored)) {
    normalized = fallback;
  } else if (floored < min) {
    normalized = clampBelow ? min : fallback;
  } else {
    normalized = Math.min(floored, max);
  }

  if (normalized !== value) {
    warnCorrected({ option, received: value, used: normalized, expected: describeRange(min, max) });
  }
  return normalized;
}

function describeRange(min: number, max: number): string {
  if (Number.isFinite(min) && Number.isFinite(max)) { return `an integer between ${min} and ${max}`; }
  if (min === 1) { return 'a positive integer'; }
  return 'an integer';
}
