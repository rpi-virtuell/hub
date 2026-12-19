// Der eine Sendeweg und die Listen-Regel (docs/daten.md, „Sendeweg“ und „Listen-Regel“).
// Gesendet wird nur auf Klick des Knopfes, der die Aktion nennt; „nur ansehen“ hat keinen Signer.
import { lastValueFrom, takeWhile, timeout, toArray } from 'rxjs';
import { RELAYS } from '$lib/config/relays.js';
import { eventStore, pool } from '$lib/stores/nostr-infrastructure.svelte.js';
import { ich, signer } from '$lib/stores/ich.svelte.js';

/**
 * @typedef {import('nostr-tools').Event} NostrEvent
 * @typedef {{ kind: number, tags?: string[][], content?: string, created_at?: number }} Vorlage
 */

/** Höchstens so lange je Relay, beim Senden und beim frischen Holen. */
export const RELAY_MS = 8000;

const jetzt = () => Math.floor(Date.now() / 1000);

/**
 * Signiert die Vorlage und sendet sie an die drei RELAYS, oder an `relays` (Inhalte mit `h`-Tag und
 * Teilungen gehen auch an die Relays der Communities, `zielRelays` in `$lib/teilen`). Gezählt wird nur `OK true`.
 * Wirft mit deutscher Meldung, wenn nicht signiert werden kann oder das Signieren abbricht.
 * @param {Vorlage} vorlage
 * @param {string[]} [relays]
 * @returns {Promise<{ ok: number, von: number, ev: NostrEvent }>}
 */
export async function senden(vorlage, relays = RELAYS) {
  const s = signer();
  if (!s) throw new Error('Zum Mitmachen bitte mit Schlüssel anmelden.');
  const vorlageFertig = {
    kind: vorlage.kind,
    tags: vorlage.tags ?? [],
    content: vorlage.content ?? '',
    created_at: Math.max(jetzt(), vorlage.created_at ?? 0)
  };
  /** @type {NostrEvent} */
  let ev;
  try {
    ev = /** @type {NostrEvent} */ (await s.signEvent(vorlageFertig));
  } catch {
    throw new Error('Signieren abgebrochen.');
  }
  const antworten = await Promise.all(
    relays.map((url) =>
      pool
        .relay(url)
        .publish(ev, { timeout: RELAY_MS, retries: 0, reconnect: 0 })
        .then(
          (r) => r?.ok === true,
          () => false
        )
    )
  );
  const ok = antworten.filter(Boolean).length;
  // Angenommenes zeigt die Seite sofort (und es gilt als Kopie, die die Sitzung kennt)
  if (ok > 0) eventStore.add(ev);
  return { ok, von: relays.length, ev };
}

/**
 * Holt frisch von jedem der drei RELAYS (am Zwischenspeicher vorbei) in den eventStore. Wirft, wenn nicht
 * jedes Relay mit EOSE geantwortet hat: Gerade das schweigende Relay könnte die neueste Fassung halten.
 * @param {import('nostr-tools').Filter} filter
 */
export async function frischHolen(filter) {
  let antworten;
  try {
    antworten = await Promise.all(
      RELAYS.map((url) =>
        // req statt request: request endet auch bei einem stillen CLOSE ohne Fehler, als wäre nichts da.
        lastValueFrom(
          pool
            .relay(url)
            .req(filter)
            .pipe(
              takeWhile((m) => m.type !== 'EOSE' && m.type !== 'CLOSED', true),
              timeout(RELAY_MS),
              toArray()
            )
        )
      )
    );
  } catch {
    antworten = null;
  }
  if (!antworten || antworten.some((l) => l.at(-1)?.type !== 'EOSE'))
    throw new Error('Nicht alle Relays haben geantwortet; nichts gesendet.');
  // Der eventStore prüft die Signatur und hält je Adresse die neueste Fassung, auch die gesendete.
  for (const l of antworten) for (const m of l) if (m.type === 'EVENT') eventStore.add(m.event);
}

/**
 * Die aktuelle Liste der angemeldeten Person (Listen-Regel): frisch geholt, oder die neuere Kopie, die
 * die Sitzung schon kennt. Wirft wie `frischHolen`.
 * @param {number} kind 3, 30000 oder 30004
 * @param {string} [d]
 * @returns {Promise<NostrEvent | null>} null: Es gibt die Liste noch nicht.
 */
export async function listeFrischHolen(kind, d) {
  const hex = ich()?.hex;
  if (!hex) throw new Error('Zum Mitmachen bitte mit Schlüssel anmelden.');
  await frischHolen({ kinds: [kind], authors: [hex], ...(d === undefined ? {} : { '#d': [d] }) });
  return eventStore.getReplaceable(kind, hex, d) ?? null;
}

/**
 * Hängt den Tag an die Liste; alle bisherigen Tags und `content` bleiben. Ist der Tag (Name und Wert)
 * schon da, kommt `alt` unverändert zurück: dann nichts senden. Für eine neue Liste `alt` als Vorlage
 * geben, etwa `{ kind: 30004, tags: [['d', 'sammlung']], content: '' }`.
 * `created_at` liegt hinter der alten Fassung, damit Relays die neue auch bei gleicher Sekunde nehmen.
 * @template {Vorlage} T
 * @param {T} alt
 * @param {string[]} tag
 * @returns {T | Vorlage}
 */
export function listeErgaenzen(alt, tag) {
  const tags = alt.tags ?? [];
  if (tags.some((t) => t[0] === tag[0] && t[1] === tag[1])) return alt;
  return {
    kind: alt.kind,
    tags: [...tags, tag],
    content: alt.content ?? '',
    created_at: (alt.created_at ?? 0) + 1
  };
}

/**
 * Nimmt den Tag (Name und Wert) aus der Liste; alles Übrige bleibt. Fehlt er, kommt `alt` unverändert
 * zurück: dann nichts senden.
 * @template {Vorlage} T
 * @param {T} alt
 * @param {string[]} tag
 * @returns {T | Vorlage}
 */
export function listeOhne(alt, tag) {
  const tags = alt.tags ?? [];
  const rest = tags.filter((t) => !(t[0] === tag[0] && t[1] === tag[1]));
  if (rest.length === tags.length) return alt;
  return {
    kind: alt.kind,
    tags: rest,
    content: alt.content ?? '',
    created_at: (alt.created_at ?? 0) + 1
  };
}
