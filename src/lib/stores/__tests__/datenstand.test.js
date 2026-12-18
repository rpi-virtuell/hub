import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Subject } from 'rxjs';

/** @type {{ subject: Subject<any>, opts: any }[]} */
let aufrufe = [];
vi.mock('$lib/loaders/base.js', () => ({
  fetchEvents: vi.fn((_relays, _filters, opts) => {
    const subject = new Subject();
    aufrufe.push({ subject, opts });
    return subject;
  })
}));

const { ladeAnsicht } = await import('$lib/stores/datenstand.svelte.js');
const { RETRY_MS } = await import('$lib/config/relays.js');

const EV = { id: 'a', kind: 31923 };

beforeEach(() => {
  aufrufe = [];
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-18T10:00:00Z'));
});
afterEach(() => vi.useRealTimers());

describe('ladeAnsicht', () => {
  it('antworten die Relays: live und Zeitpunkt gemerkt', () => {
    const a = ladeAnsicht('t-live', [{ kinds: [31923] }]);
    a.start();
    expect(a.stand.art).toBe('laedt');
    aufrufe[0].subject.next(EV);
    aufrufe[0].subject.complete();
    expect(a.stand.art).toBe('live');
    expect(localStorage.getItem('relihub:stand:t-live')).toBe(String(Date.now()));
  });

  it('ohne Antwort, mit Zwischenspeicher: zwischenspeicher mit seit', () => {
    localStorage.setItem('relihub:stand:t-cache', '1797000000000');
    const a = ladeAnsicht('t-cache', [{ kinds: [31923] }]);
    a.start();
    aufrufe[0].subject.next(EV); // aus dem Zwischenspeicher
    aufrufe[0].opts.onError(new Error('Zeitgrenze'));
    aufrufe[0].subject.complete();
    expect(a.stand.art).toBe('zwischenspeicher');
    expect(a.stand.seit).toBe(1797000000000);
  });

  it('ohne Antwort und ohne Zwischenspeicher: leer', () => {
    const a = ladeAnsicht('t-leer', [{ kinds: [31923] }]);
    a.start();
    aufrufe[0].opts.onError(new Error('alle tot'));
    aufrufe[0].subject.complete();
    expect(a.stand.art).toBe('leer');
  });

  it('ladeAnsicht fragt binnen RETRY_MS nicht erneut', () => {
    const a = ladeAnsicht('t-retry', [{ kinds: [31923] }]);
    a.start();
    aufrufe[0].subject.complete();
    vi.advanceTimersByTime(30_000);
    ladeAnsicht('t-retry', [{ kinds: [31923] }]).start();
    expect(aufrufe).toHaveLength(1);
    vi.advanceTimersByTime(31_000);
    ladeAnsicht('t-retry', [{ kinds: [31923] }]).start();
    expect(aufrufe).toHaveLength(2);
  });

  it('während die Abfrage läuft, fragt ein zweiter Start nicht', () => {
    ladeAnsicht('t-flug', [{ kinds: [1] }]).start();
    ladeAnsicht('t-flug', [{ kinds: [1] }]).start();
    expect(aufrufe).toHaveLength(1);
  });

  it('nach Fehlschlag nennt wiederAb den nächsten Versuch', () => {
    const a = ladeAnsicht('t-wieder', [{ kinds: [1] }]);
    a.start();
    aufrufe[0].opts.onError(new Error('alle tot'));
    aufrufe[0].subject.complete();
    expect(a.stand.wiederAb).toBe(Date.now() + RETRY_MS);
  });
});
