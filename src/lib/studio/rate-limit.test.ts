import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkRateLimit,
  checkRouteAndClientLimit,
  resetMemoryRateLimits,
  type DurableLimiter,
} from './rate-limit.ts';

test('falls back to the in-memory limiter when no durable store is configured', async () => {
  resetMemoryRateLimits();
  assert.deepEqual(await checkRateLimit('a', 2, 60_000, null), { ok: true });
  assert.deepEqual(await checkRateLimit('a', 2, 60_000, null), { ok: true });
  const blocked = await checkRateLimit('a', 2, 60_000, null);
  assert.equal(blocked.ok, false);
});

test('uses the durable store when present and trusts its verdict', async () => {
  resetMemoryRateLimits();
  const calls: string[] = [];
  const durable: DurableLimiter = {
    async limit(key) {
      calls.push(key);
      return { ok: false, retryAfterSeconds: 7 };
    },
  };
  assert.deepEqual(await checkRateLimit('k', 5, 1000, durable), { ok: false, retryAfterSeconds: 7 });
  assert.deepEqual(calls, ['k']);
});

test('fails open to the in-memory limiter when the durable store throws', async () => {
  resetMemoryRateLimits();
  const originalError = console.error;
  console.error = () => {};
  try {
    const durable: DurableLimiter = {
      async limit() {
        throw new Error('redis down');
      },
    };
    assert.deepEqual(await checkRateLimit('x', 1, 60_000, durable), { ok: true });
    assert.equal((await checkRateLimit('x', 1, 60_000, durable)).ok, false);
  } finally {
    console.error = originalError;
  }
});

test('the shared route ceiling applies across distinct clients', async () => {
  resetMemoryRateLimits();
  assert.equal((await checkRouteAndClientLimit('image', 'ip1', 5, 2, 60_000, null)).ok, true);
  assert.equal((await checkRouteAndClientLimit('image', 'ip2', 5, 2, 60_000, null)).ok, true);
  assert.equal((await checkRouteAndClientLimit('image', 'ip3', 5, 2, 60_000, null)).ok, false);
});
