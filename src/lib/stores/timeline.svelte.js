// Lesen aus dem eventStore für Komponenten. Profile nach edufeed-app src/lib/stores/profile-map.svelte.js
// (Stand 07fac479e), gekürzt für rpi-virtuell: ein Timeline-Modell über kind 0 statt einer Subscription je Schlüssel.
import { TimelineModel } from 'applesauce-core/models';
import { eventStore } from '$lib/stores/nostr-infrastructure.svelte.js';
import { fetchEvents } from '$lib/loaders/base.js';
import { RELAYS } from '$lib/config/relays.js';
import { profilAus } from '$lib/helpers/profil.js';
import { istHex64 } from '$lib/helpers/tags.js';
import { unique } from '$lib/helpers/unique.js';
import { filterFuer, passt } from '$lib/helpers/inhalt.js';

/**
 * @typedef {import('nostr-tools').Filter} Filter
 * @typedef {import('nostr-tools').Event} NostrEvent
 * @typedef {import('$lib/helpers/profil.js').Profil} Profil
 */

/**
 * Events aus dem eventStore, neueste zuerst, je Adresse die neueste Fassung, Gelöschtes fällt heraus.
 * Fragt nicht bei den Relays: das tut `ladeAnsicht` der Ansicht. Abonniert neu, wenn sich die
 * Filter ändern; `null` heißt „nichts“. Nur bei der Initialisierung einer Komponente aufrufen.
 * @param {() => Filter[] | null} getFilters
 * @returns {() => NostrEvent[]}
 */
export function useTimeline(getFilters) {
  /** @type {NostrEvent[]} */
  let events = $state.raw([]);
  $effect(() => {
    const filters = getFilters();
    if (!filters?.length) {
      events = [];
      return;
    }
    const sub = eventStore
      .model(TimelineModel, filters)
      .subscribe((evs) => (events = /** @type {NostrEvent[]} */ (evs)));
    return () => sub.unsubscribe();
  });
  return () => events;
}

/** Schlüssel, deren Profil in dieser Sitzung schon nachgefragt wurde: nie ein zweites Mal. */
// eslint-disable-next-line svelte/prefer-svelte-reactivity -- Merkliste, nichts zeigt sie an
const angefragt = new Set();
/** Wartezeit, damit zuerst die Abfrage der Ansicht die Profile bringen kann. */
const NACHFRAGE_MS = 2000;

/**
 * Profile (`profilAus`) zu einer Menge von Hex-Schlüsseln. Am besten trägt die Ansicht
 * `{ kinds: [0], authors }` in ihren eigenen `ladeAnsicht`-Filtern; was danach noch fehlt,
 * holt dieser Hook nach kurzer Wartezeit in einer gebündelten Abfrage, je Schlüssel einmal je Sitzung.
 * Schlüssel ohne brauchbares Profil fehlen in der Map.
 * @param {() => Iterable<string>} getHexes
 * @returns {() => Map<string, Profil>}
 */
export function useProfileMap(getHexes) {
  const hexes = $derived(unique([...getHexes()]).filter(istHex64));
  const events = useTimeline(() => (hexes.length ? [{ kinds: [0], authors: hexes }] : null));

  $effect(() => {
    const offen = hexes.filter((h) => !angefragt.has(h));
    if (!offen.length) return;
    const zeit = setTimeout(() => {
      const fehlt = offen.filter((h) => !angefragt.has(h) && !eventStore.hasReplaceable(0, h));
      if (!fehlt.length) return;
      for (const h of fehlt) angefragt.add(h);
      fetchEvents(RELAYS, [{ kinds: [0], authors: fehlt }], { cache: true }).subscribe();
    }, NACHFRAGE_MS);
    return () => clearTimeout(zeit);
  });

  const profile = $derived(
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- wird nur neu gebildet, nie verändert
    new Map(
      events()
        .map((ev) => /** @type {[string, Profil | null]} */ ([ev.pubkey, profilAus(ev)]))
        .filter((x) => x[1] !== null)
    )
  );
  return () => /** @type {Map<string, Profil>} */ (profile);
}

/**
 * Ein Profil zu einem Hex-Schlüssel, sonst undefined. Wie `useProfileMap`.
 * @param {() => string | null | undefined} getHex
 * @returns {() => Profil | undefined}
 */
export function useProfile(getHex) {
  const profile = useProfileMap(() => {
    const h = getHex();
    return h ? [h] : [];
  });
  return () => {
    const h = getHex();
    return h ? profile().get(h) : undefined;
  };
}

/** Filter der Verweise, die in dieser Sitzung schon nachgefragt wurden. */
// eslint-disable-next-line svelte/prefer-svelte-reactivity -- Merkliste, nichts zeigt sie an
const verweisGefragt = new Set();
/** @type {Filter[]} gesammelt aus allen Texten der Ansicht, dann eine Abfrage */
let verweisOffen = [];
/** @type {ReturnType<typeof setTimeout> | undefined} */
let verweisZeit;

/**
 * Events zu den Nostr-Verweisen in Texten (helpers/inhalt.js). Fragt wie `useProfileMap` nach kurzer
 * Wartezeit nach, was der eventStore nicht hat: alle Texte einer Ansicht zusammen in einer Abfrage,
 * nur bei den eigenen Relays (Hinweise auf fremde Relays im Code bleiben unbenutzt), je Filter einmal.
 * @param {() => import('$lib/helpers/inhalt.js').NostrTeil[]} getVerweise
 * @returns {(v: import('$lib/helpers/inhalt.js').NostrTeil) => NostrEvent | undefined}
 */
export function useVerweise(getVerweise) {
  const filters = $derived(filterFuer(getVerweise()));
  const events = useTimeline(() => (filters.length ? filters : null));

  $effect(() => {
    const neu = filters.filter((f) => !verweisGefragt.has(JSON.stringify(f)));
    if (!neu.length) return;
    for (const f of neu) verweisGefragt.add(JSON.stringify(f));
    verweisOffen.push(...neu);
    clearTimeout(verweisZeit);
    verweisZeit = setTimeout(() => {
      const fehlt = verweisOffen.filter((f) => !eventStore.getByFilters(f).length);
      verweisOffen = [];
      if (fehlt.length) fetchEvents(RELAYS, fehlt, { cache: true }).subscribe();
    }, 500);
  });

  return (v) => events().find((ev) => passt(v, ev));
}
