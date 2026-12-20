/**
 * Validation of numeric options.
 *
 * Out-of-range values are clamped rather than thrown, so a misconfigured app keeps
 * running, and the correction is reported through `console.warn` outside production
 * so the mistake is still visible in development.
 */

const LOG_PREFIX = '[vue-use-calendar]';

// Declared locally rather than pulling in @types/node: the library has no Node dependency,
// and bundlers replace `process.env.NODE_ENV` at build time.
declare const process: { env: Record<string, string | undefined> };

/** True unless the bundle was built for production.
 *
 *  Written as the bare literal `process.env.NODE_ENV` because that exact expression is what
 *  bundlers replace: a `typeof process` guard or `process.env?.` would survive the build and,
 *  in a browser with no `process`, report development forever. Unbundled ESM has no `process`
 *  at all and lands in the catch. */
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

/**
 * Normalize a numeric option to an integer within `[min, max]`. Fractions are floored, values
 * above `max` are clamped, and anything non-finite — or below `min`, unless `clampBelow` —
 * becomes `fallback`. `undefined` yields `fallback` without a warning: it means "not set".
 * Every other correction is reported through `warnCorrected`.
 */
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
