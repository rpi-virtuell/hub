// Gefällt mir: kind 7 (NIP-25), nur an Einträge mit 64-stelliger Event-Kennung.
import { tagWert } from '$lib/helpers/tags.js';
import { senden } from '$lib/stores/senden.js';
import { meldung, zielAdresse } from './liste.js';

/** @param {import('nostr-tools').Event} ev */
export function reaktionVorlage(ev) {
  const adr = zielAdresse(ev);
  return {
    kind: 7,
    content: '+',
    tags: [
      ['e', ev.id],
      ['p', ev.pubkey],
      ['a', adr],
      ['k', String(ev.kind)]
    ]
  };
}

/** @param {import('nostr-tools').Event} ev */
export async function gefaellt(ev) {
  const vorlage = reaktionVorlage(ev);
  return meldung(
    `Gefällt dir: ${tagWert(ev, 'title') || tagWert(ev, 'name') || 'ohne Titel'}.`,
    await senden(vorlage)
  );
}
