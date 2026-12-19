import { describe, expect, it, vi } from 'vitest';
import { lastValueFrom, of, throwError, toArray } from 'rxjs';

const request = vi.fn();
vi.mock('$lib/stores/nostr-infrastructure.svelte.js', async () => {
  const { EventStore } = await import('applesauce-core');
  return { pool: { request }, eventStore: new EventStore() };
});

const { fetchEvents } = await import('$lib/loaders/base.js');
const { RELAYS } = await import('$lib/config/relays.js');

describe('fetchEvents', () => {
  it('fetchEvents sendet alle Filter in einem Aufruf an RELAYS', async () => {
    request.mockReset().mockReturnValue(of());
    await lastValueFrom(
      fetchEvents(RELAYS, [{ kinds: [31923] }, { kinds: [30023] }]).pipe(toArray())
    );
    expect(request).toHaveBeenCalledTimes(1);
    const [relays, filters] = request.mock.calls[0];
    expect(relays).toEqual(RELAYS);
    expect(filters).toHaveLength(2);
  });

  it('fetchEvents endet sauber, wenn alle Relays scheitern', async () => {
    request.mockReset().mockReturnValue(throwError(() => new Error('alle tot')));
    const onError = vi.fn();
    const events = await lastValueFrom(
      fetchEvents(RELAYS, { kinds: [1] }, { onError }).pipe(toArray())
    );
    expect(events).toEqual([]);
    expect(onError).toHaveBeenCalledTimes(1);
  });
});
