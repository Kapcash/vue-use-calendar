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
export function warnCorrected(option: string, received: unknown, used: unknown, expected: string): void {
  if (!isDev()) { return; }
  console.warn(`${LOG_PREFIX} \`${option}\` expects ${expected}, received ${String(received)}. Using ${String(used)} instead.`);
}

/** Report a misuse that cannot be corrected automatically. Silent in production builds. */
export function warnDev(message: string): void {
  if (!isDev()) { return; }
  console.warn(`${LOG_PREFIX} ${message}`);
}

/**
 * Normalize an option to an integer >= 1. Non-finite values and values below 1 fall
 * back to `fallback`; fractional values are floored. `undefined` yields `fallback`
 * without a warning — it means "not set".
 */
export function normalizePositiveInt(value: number | undefined, fallback: number, option: string): number {
  if (value === undefined) { return fallback; }

  const floored = Math.floor(value);
  const normalized = Number.isFinite(floored) && floored >= 1 ? floored : Math.max(1, fallback);

  if (normalized !== value) {
    warnCorrected(option, value, normalized, 'a positive integer');
  }
  return normalized;
}

/**
 * Normalize an option to an integer >= 0, capped at `max`. Non-finite values fall back
 * to `fallback`; fractional values are floored.
 */
export function normalizeCount(value: number | undefined, fallback: number, max: number, option: string): number {
  if (value === undefined) { return fallback; }

  const floored = Math.floor(value);
  let normalized: number;
  if (!Number.isFinite(floored) || floored < 0) {
    normalized = Math.max(0, fallback);
  } else {
    normalized = Math.min(floored, max);
  }

  if (normalized !== value) {
    warnCorrected(option, value, normalized, `an integer between 0 and ${max}`);
  }
  return normalized;
}

/** Clamp an option into `[min, max]`, flooring fractions and reporting any correction. */
export function clampInt(value: number, min: number, max: number, option: string): number {
  const floored = Math.floor(value);
  const normalized = Number.isFinite(floored) ? Math.min(Math.max(floored, min), max) : min;

  if (normalized !== value) {
    warnCorrected(option, value, normalized, `an integer between ${min} and ${max}`);
  }
  return normalized;
}

/** Floor an option to an integer, reporting the correction. Non-finite values yield `fallback`. */
export function normalizeInt(value: number, fallback: number, option: string): number {
  const floored = Math.floor(value);
  const normalized = Number.isFinite(floored) ? floored : fallback;

  if (normalized !== value) {
    warnCorrected(option, value, normalized, 'an integer');
  }
  return normalized;
}
