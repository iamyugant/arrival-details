import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { allowPerHour } from './rate-limit';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('stops one guest at the limit for an hour, and nobody else', () => {
  const isAllowed = allowPerHour(2);
  expect([isAllowed('ada'), isAllowed('ada'), isAllowed('ada')]).toEqual([true, true, false]);
  expect(isAllowed('bo')).toBe(true);

  vi.advanceTimersByTime(3_600_000);
  expect(isAllowed('ada')).toBe(true);
});
