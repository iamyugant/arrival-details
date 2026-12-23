const HOUR = 3_600_000;

/**
 * Limits how often each guest can call the function. The counts live in this server's memory, so with
 * `maxInstances` servers a guest could get that many times the limit, and a restart clears them.
 */
export function allowPerHour(limit: number): (guestId: string) => boolean {
  let counts = new Map<string, number>();
  let startedAt = Date.now();

  return (guestId) => {
    if (Date.now() - startedAt >= HOUR) {
      counts = new Map();
      startedAt = Date.now();
    }
    const count = (counts.get(guestId) ?? 0) + 1;
    counts.set(guestId, count);
    return count <= limit;
  };
}
