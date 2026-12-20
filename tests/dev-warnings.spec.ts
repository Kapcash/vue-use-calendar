import { describe, it, expect, vi, afterEach } from 'vitest';
import { isDev, warnDev } from '../lib/utils/validate';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('isDev — dev-only warnings', () => {
  it('is silent in a production build', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(isDev()).toBe(false);
    warnDev('should not print');
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns outside production', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    warnDev('visible');
    expect(warn).toHaveBeenCalledWith('[vue-use-calendar] visible');
  });

  it('treats a runtime with no `process` (unbundled browser ESM) as development', () => {
    const realProcess: unknown = Reflect.get(globalThis, 'process');
    // Simulate the browser: the global is absent, so reading `process.env` throws.
    Reflect.set(globalThis, 'process', undefined);
    try {
      expect(isDev()).toBe(true);
    } finally {
      Reflect.set(globalThis, 'process', realProcess);
    }
  });
});
