import * as Sentry from '@sentry/react';
import { onCLS, onINP, onLCP, type Metric } from 'web-vitals';

export type WebVitalName = 'LCP' | 'INP' | 'CLS';

export interface CoreWebVitalSample {
  name: WebVitalName;
  value: number;
  unit: 'millisecond' | 'none';
  rating: 'good' | 'needs-improvement' | 'poor';
}

export function getWebVitalUnit(name: WebVitalName): 'millisecond' | 'none' {
  // CLS is strictly dimensionless (ratio); never report CLS in milliseconds.
  return name === 'CLS' ? 'none' : 'millisecond';
}

export function rateWebVital(name: WebVitalName, value: number): CoreWebVitalSample['rating'] {
  if (name === 'LCP') {
    return value <= 2500 ? 'good' : value <= 4000 ? 'needs-improvement' : 'poor';
  }
  if (name === 'INP') {
    return value <= 200 ? 'good' : value <= 500 ? 'needs-improvement' : 'poor';
  }
  return value <= 0.1 ? 'good' : value <= 0.25 ? 'needs-improvement' : 'poor';
}

let sentryInitialized = false;

export function initObservability(): boolean {
  if (sentryInitialized) {
    return true;
  }

  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
  Sentry.init({
    dsn: dsn && dsn.trim().length > 0 ? dsn.trim() : undefined,
    environment: (import.meta.env.VITE_SENTRY_ENVIRONMENT as string | undefined) ?? 'development',
    release: (import.meta.env.VITE_APP_RELEASE as string | undefined) ?? 'mandanfc-tracker@1.0.0',
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: 1.0,
    tracePropagationTargets: ['localhost', /^https:\/\/api\.s3t-lab6\.uit\.edu\.vn/],
    enabled: Boolean(dsn && dsn.trim().length > 0),
  });

  sentryInitialized = true;
  return Boolean(dsn && dsn.trim().length > 0);
}

/**
 * Reports Core Web Vitals with accurate units (millisecond for LCP/INP, dimensionless 'none' for CLS)
 * alongside Sentry browserTracingIntegration automatic RUM measurement.
 */
export function trackCoreWebVital(
  metric: { name: WebVitalName; value: number },
  reporter: (name: string, value: number, unit: 'millisecond' | 'none') => void = (
    name,
    value,
    unit,
  ) => {
    Sentry.setMeasurement(name, value, unit);
  },
): CoreWebVitalSample {
  const unit = getWebVitalUnit(metric.name);
  reporter(metric.name, metric.value, unit);
  return {
    name: metric.name,
    value: metric.value,
    unit,
    rating: rateWebVital(metric.name, metric.value),
  };
}

export function subscribeWebVitals(onSample: (sample: CoreWebVitalSample) => void): void {
  const handle = (name: WebVitalName) => (metric: Metric) => {
    const sample = trackCoreWebVital({ name, value: metric.value });
    onSample(sample);
  };
  onLCP(handle('LCP'));
  onINP(handle('INP'));
  onCLS(handle('CLS'));
}
