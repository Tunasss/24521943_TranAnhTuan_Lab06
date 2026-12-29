import { describe, expect, it, vi } from 'vitest';
import { getWebVitalUnit, rateWebVital, trackCoreWebVital } from './observability';

describe('Sentry RUM Core Web Vitals unit correctness', () => {
  it('uses dimensionless unit "none" for CLS and "millisecond" for LCP and INP', () => {
    expect(getWebVitalUnit('CLS')).toBe('none');
    expect(getWebVitalUnit('LCP')).toBe('millisecond');
    expect(getWebVitalUnit('INP')).toBe('millisecond');
  });

  it('reports CLS with unit "none" instead of erroneous millisecond unit', () => {
    const spy = vi.fn();
    const cls = trackCoreWebVital({ name: 'CLS', value: 0.03 }, spy);
    const lcp = trackCoreWebVital({ name: 'LCP', value: 1420 }, spy);
    const inp = trackCoreWebVital({ name: 'INP', value: 84 }, spy);

    expect(spy).toHaveBeenNthCalledWith(1, 'CLS', 0.03, 'none');
    expect(spy).toHaveBeenNthCalledWith(2, 'LCP', 1420, 'millisecond');
    expect(spy).toHaveBeenNthCalledWith(3, 'INP', 84, 'millisecond');

    expect(cls.rating).toBe('good');
    expect(lcp.rating).toBe('good');
    expect(inp.rating).toBe('good');
    expect(rateWebVital('CLS', 0.3)).toBe('poor');
  });
});
