import type { BartenderStatus, Pour, Settings } from './types';

/** Talks to the bartender service on the Pi over WiFi. See /docs/API.md. */

const TIMEOUT_MS = 5000;

export class BartenderError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

export function baseUrl(host: string): string {
  const trimmed = host.trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}

async function request<T>(settings: Settings, path: string, body?: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${baseUrl(settings.host)}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await res.text();
    let data: any = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new BartenderError(`${settings.host} answered, but not like a bartender. Check the address.`, res.status);
    }
    if (!res.ok) {
      const message =
        res.status === 409 ? 'The bartender is busy pouring.' : data?.error ?? `Request failed (${res.status}).`;
      throw new BartenderError(message, res.status);
    }
    return data as T;
  } catch (err) {
    if (err instanceof BartenderError) throw err;
    if ((err as Error)?.name === 'AbortError') {
      throw new BartenderError(`No answer from ${settings.host}. Is the bartender on and on the same WiFi?`);
    }
    throw new BartenderError(`Can't reach ${settings.host}.`);
  } finally {
    clearTimeout(timer);
  }
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function getStatus(settings: Settings): Promise<BartenderStatus> {
  if (settings.demoMode) {
    await wait(200);
    return { ok: true, busy: false, pumps: 6, version: 'demo' };
  }
  return request<BartenderStatus>(settings, '/api/status');
}

export async function pour(settings: Settings, drink: string, pours: Pour[]): Promise<{ job_id: string }> {
  if (settings.demoMode) {
    await wait(600);
    return { job_id: 'demo' };
  }
  return request(settings, '/api/pour', { drink, pours });
}

export async function stopAll(settings: Settings): Promise<void> {
  if (settings.demoMode) return;
  await request(settings, '/api/stop', {});
}

export async function prime(settings: Settings, pump: number, seconds: number): Promise<void> {
  if (settings.demoMode) {
    await wait(300);
    return;
  }
  await request(settings, '/api/prime', { pump, seconds });
}

export async function clean(settings: Settings, seconds: number): Promise<void> {
  if (settings.demoMode) {
    await wait(300);
    return;
  }
  await request(settings, '/api/clean', { seconds });
}
