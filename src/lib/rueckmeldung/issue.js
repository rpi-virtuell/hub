// Nach edufeed-app src/lib/helpers/issue-report.js: eine Rückmeldung als NIP-34-Issue (kind 1621) im Repo,
// wie `ngit issue create`. Angehängt wird nur Pfad, Version, User-Agent und ggf. der Fehler; nie Inhalte oder Konto.
import { nip19 } from 'nostr-tools';

/** laocs Repo-Ankündigung (kind 30617, d=reli-hub): relays und maintainers gespiegelt, ohne Abfrage vorab. */
export const REPO = Object.freeze({
  koordinate: '30617:1c5ff3caacd842c01dca8f378231b16617516d214da75c7aeabbe9e1efe9c0f6:reli-hub',
  relays: Object.freeze([
    'wss://relay.ngit.dev',
    'wss://gitnostr.com',
    'wss://ngit.danconwaydev.com',
    'wss://groups.edufeed.org'
  ]),
  maintainer: Object.freeze([
    '1c5ff3caacd842c01dca8f378231b16617516d214da75c7aeabbe9e1efe9c0f6',
    '1bf3806bd3f0af9f17a2afbc2478f5cbc4b0336db2dfb20984efbe9dfbbd0b47',
    '4fa5d1c413e2b45e10d40bf3562ab701a5331206e359c90baae0e99bfd6c6e41',
    '3c35fc4a95a306b4ca418d678d03c91376a759d4078043436d11095efa5a25c9',
    'f0a250fda57445e71fca119fdd6179ac3d915f043bb4594856e79a733145a00f'
  ])
});

/**
 * Der Kontext als Markdown-Liste. Der Pfad endet vor `?` und `#` (dort stehen Zuschnitt und Codes).
 * @param {{ pfad: string, version?: string, userAgent?: string, fehler?: string }} k
 */
export function kontextAus({ pfad, version, userAgent, fehler }) {
  const z = [`- Pfad: \`${pfad.split(/[?#]/)[0] || '/'}\``];
  if (version) z.push(`- Version: ${version}`);
  if (userAgent) z.push(`- Browser: ${userAgent}`);
  if (fehler) z.push(`- Fehler: ${fehler}`);
  return z.join('\n');
}

/**
 * @param {{ betreff: string, text: string, art: 'fehler'|'idee', kontext: string }} r
 * @returns {{ kind: 1621, content: string, tags: string[][] }}
 */
export function issueVorlage({ betreff, text, art, kontext }) {
  const subject = (betreff || '').trim();
  if (!subject) throw new Error('Bitte einen Betreff angeben.');
  const hint = REPO.relays[0];
  return {
    kind: 1621,
    content: `${(text || '').trim()}\n\n---\n${kontext}`,
    tags: [
      // Wie ngit: jede Maintainer-Ankündigung, denn die Grasp-Relays nehmen ein Issue nur an, wenn es ein
      // Repo nennt, das bei ihnen angekündigt ist (dort steht 3c35…s, nicht laocs). laocs geht als Maintainer durch.
      ['a', REPO.koordinate, hint],
      ...REPO.maintainer
        .filter((p) => !REPO.koordinate.includes(p))
        .map((p) => ['a', `30617:${p}:reli-hub`, hint]),
      ...REPO.maintainer.map((p) => ['p', p, hint]),
      ['subject', subject],
      ['t', art === 'idee' ? 'feature' : 'bug'],
      ['t', 'in-app-report']
    ]
  };
}

/** @param {{ id: string, pubkey: string }} ev */
export const issueLink = (ev) =>
  'https://gitworkshop.dev/' +
  nip19.neventEncode({ id: ev.id, author: ev.pubkey, relays: [REPO.relays[0]] });
