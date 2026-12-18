import { describe, expect, it } from 'vitest';
import { CO_SCHLUESSEL, FO_HEX, RV_NEWS_HEX } from '$lib/config/quellen.js';
import { NEWS_RELAYS, absenderName, auszug, communitiesVon, istNews, newsZeit } from '../news.js';

const PK = 'b'.repeat(64);
/** @param {string[][]} tags @param {string} [pubkey] */
const ev = (tags, pubkey = PK) =>
  /** @type {import('nostr-tools').Event} */ ({
    id: '1',
    kind: 30023,
    pubkey,
    created_at: 100,
    content: '',
    sig: '',
    tags
  });

describe('News', () => {
  it('nur Beiträge mit Titel und d, ohne Seiten', () => {
    expect(
      istNews(
        ev([
          ['d', 'a'],
          ['title', 'T']
        ])
      )
    ).toBe(true);
    expect(istNews(ev([['d', 'a']]))).toBe(false);
    expect(
      istNews(
        ev([
          ['d', 'a'],
          ['title', 'T'],
          ['l', 'seite', 'foerbico/typ']
        ])
      )
    ).toBe(false);
  });
  it('Zeit aus published_at, sonst created_at', () => {
    expect(newsZeit(ev([['published_at', '50']]))).toBe(50);
    expect(newsZeit(ev([]))).toBe(100);
  });
  it('Communities aus h-Tags und Absender, je einmal', () => {
    const [a, b] = CO_SCHLUESSEL;
    expect(
      communitiesVon(
        ev(
          [
            ['h', b.hex],
            ['h', b.hex]
          ],
          a.hex
        )
      ).map((c) => c.id)
    ).toEqual([a.id, b.id]);
    expect(communitiesVon(ev([['h', 'x']]))).toEqual([]);
  });
  it('Absender: Profil, sonst fester Name', () => {
    expect(absenderName(PK, { name: 'Ana' })).toBe('Ana');
    expect(absenderName(RV_NEWS_HEX, undefined)).toBe('rpi-virtuell');
    expect(absenderName(PK, undefined)).toBe('');
    expect(absenderName(FO_HEX, { name: 'FOERBICO' })).toBe('OER-Community');
  });
  it('Auszug: summary, sonst Text ohne Markdown, gekürzt', () => {
    expect(auszug(ev([['summary', 'Kurz']]))).toBe('Kurz');
    expect(auszug({ ...ev([]), content: '# Titel\n\n**fett** [Link](x)' })).toBe(
      'Titel fett Link x'
    );
    expect(auszug({ ...ev([]), content: 'a'.repeat(300) })).toBe('a'.repeat(240) + ' …');
  });
  it('nicht vom AMB-Relay', () => {
    expect(NEWS_RELAYS).toEqual(['wss://relay.edufeed.org', 'wss://relay-rpi.edufeed.org']);
  });
});
