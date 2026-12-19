import { beforeEach, describe, expect, it, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { nip19 } from 'nostr-tools';
import { finalizeEvent, generateSecretKey, getPublicKey } from 'nostr-tools/pure';

/** Antwort je Relay: beim Senden ein PublishResponse oder Fehler, beim Holen Events oder Fehler. */
/** @type {Record<string, any>} */
let antwort = {};
const gesendet = vi.fn();
vi.mock('$lib/stores/nostr-infrastructure.svelte.js', async (orig) => {
  const echt = /** @type {any} */ (await orig());
  return {
    ...echt,
    pool: {
      relay: (/** @type {string} */ url) => ({
        publish: async (/** @type {any} */ ev) => {
          gesendet(url, ev);
          const a = antwort[url];
          if (a instanceof Error) throw a;
          return a;
        },
        request: () =>
          antwort[url] instanceof Error
            ? throwError(() => antwort[url])
            : of(...(antwort[url] ?? [])),
        // REQ-Nachrichten wie applesauce: EVENT…, dann EOSE; `still` endet ohne EOSE (stilles CLOSE)
        req: () => {
          const a = antwort[url];
          if (a instanceof Error) return throwError(() => a);
          const ev = (/** @type {any[]} */ l) =>
            l.map((event) => ({ type: 'EVENT', from: url, id: 'x', event }));
          if (a?.still) return of(...ev(a.still));
          if (a?.closed)
            return of({ type: 'CLOSED', from: url, id: 'x', reason: 'too many subscriptions' });
          return of(...ev(a ?? []), { type: 'EOSE', from: url, id: 'x' });
        }
      })
    }
  };
});

const { RELAYS } = await import('$lib/config/relays.js');
const { anmeldenMitSchluessel, abmelden, nurAnsehen } = await import('$lib/stores/ich.svelte.js');
const { senden, listeFrischHolen, listeErgaenzen } = await import('$lib/stores/senden.js');

const sk = generateSecretKey();
const hex = getPublicKey(sk);
const [r1, r2, r3] = RELAYS;

beforeEach(async () => {
  antwort = {};
  gesendet.mockClear();
  abmelden();
  await anmeldenMitSchluessel(nip19.nsecEncode(sk));
});

describe('senden', () => {
  it('zählt nur OK true; Fehler und Ablehnung zählen nicht', async () => {
    antwort = {
      [r1]: { ok: true, from: r1 },
      [r2]: { ok: false, from: r2 },
      [r3]: new Error('weg')
    };
    const erg = await senden({ kind: 1, content: 'hallo' });
    expect(erg).toMatchObject({ ok: 1, von: 3 });
    expect(gesendet).toHaveBeenCalledTimes(3);
    const ev = gesendet.mock.calls[0][1];
    expect(erg.ev.id).toBe(ev.id);
    expect(ev.pubkey).toBe(hex);
    expect(ev.tags).toEqual([]);
  });

  it('an die übergebenen Relays, wenn welche da sind', async () => {
    const erg = await senden({ kind: 1 }, [r1, 'wss://co.example']);
    expect(erg.von).toBe(2);
    expect(gesendet.mock.calls.map((c) => c[0])).toEqual([r1, 'wss://co.example']);
  });

  it('created_at: jetzt, oder später aus der Vorlage', async () => {
    const spaeter = Math.floor(Date.now() / 1000) + 1000;
    await senden({ kind: 1, created_at: spaeter });
    expect(gesendet.mock.calls[0][1].created_at).toBe(spaeter);
    gesendet.mockClear();
    await senden({ kind: 1, created_at: 5 });
    expect(gesendet.mock.calls[0][1].created_at).toBeGreaterThan(spaeter - 2000);
  });

  it('nur ansehen sendet nie', async () => {
    nurAnsehen(nip19.npubEncode(hex));
    await expect(senden({ kind: 1 })).rejects.toThrow('mit Schlüssel anmelden');
    expect(gesendet).not.toHaveBeenCalled();
  });
});

describe('Listen-Regel', () => {
  const liste = (/** @type {number} */ t, /** @type {string[][]} */ tags) =>
    finalizeEvent(
      { kind: 30004, created_at: t, content: 'c', tags: [['d', 'sammlung'], ...tags] },
      sk
    );

  it('frisch geholt: die neueste Fassung aller Relays', async () => {
    const alt = liste(100, [['a', 'x']]);
    const neu = liste(200, [['a', 'y']]);
    antwort = { [r1]: [alt], [r2]: [neu], [r3]: [] };
    expect((await listeFrischHolen(30004, 'sammlung'))?.id).toBe(neu.id);
  });

  it('schweigt ein Relay: Fehler, nichts gesendet', async () => {
    antwort = { [r1]: [], [r2]: new Error('Zeit'), [r3]: [] };
    await expect(listeFrischHolen(3)).rejects.toThrow('Nicht alle Relays');
  });

  it('ergänzen: hinten dran, alles andere bleibt; schon da: unverändert', () => {
    const alt = liste(100, [['a', 'x']]);
    const neu = listeErgaenzen(alt, ['a', 'y']);
    expect(neu).toEqual({
      kind: 30004,
      tags: [
        ['d', 'sammlung'],
        ['a', 'x'],
        ['a', 'y']
      ],
      content: 'c',
      created_at: 101
    });
    expect(listeErgaenzen(alt, ['a', 'x'])).toBe(alt);
  });

  it('neue Liste aus einer Vorlage', () => {
    expect(listeErgaenzen({ kind: 3, tags: [] }, ['p', hex])).toMatchObject({
      kind: 3,
      tags: [['p', hex]],
      content: ''
    });
  });
});

describe('frischHolen verlangt EOSE von jedem Relay', () => {
  it('ein Relay, das ohne EOSE endet, gilt nicht als Antwort', async () => {
    antwort = { [r1]: [], [r2]: [], [r3]: { still: [] } };
    await expect(listeFrischHolen(30000, 'communities')).rejects.toThrow('nichts gesendet');
  });
  it('ein CLOSED ohne Präfix gilt nicht als Antwort', async () => {
    antwort = { [r1]: [], [r2]: [], [r3]: { closed: true } };
    await expect(listeFrischHolen(30000, 'communities')).rejects.toThrow('nichts gesendet');
  });
});
