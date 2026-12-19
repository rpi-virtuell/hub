// Daten einer Person (index.html: prOpen) für die Profilseite und die Kontakt-Voransicht:
// eine Abfrage `person:<hex>`; beide Seiten teilen sie, binnen einer Minute fragt die zweite nicht erneut.
import { untrack } from 'svelte';
import { FO_HEX } from '$lib/config/quellen.js';
import { profilAus } from '$lib/helpers/profil.js';
import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
import { useTimeline } from '$lib/stores/timeline.svelte.js';
import { communitiesAus, communitySchluessel, personFilter, ueberAus } from './logik.js';
import { CO_SCHLUESSEL } from '$lib/config/quellen.js';
import { naddrFuer } from '$lib/helpers/adresse.js';
import { SAMMLUNG_KIND, sammlungKurz } from '$lib/sammlungen/logik.js';

/**
 * @param {() => string | null | undefined} getHex gültiger Hex-Schlüssel oder null
 * @param {{ name?: string }} [opts] eigener Name der Ansicht (das eigene Profil)
 */
export function usePerson(getHex, { name = 'person' } = {}) {
  let ansicht = $state.raw(/** @type {ReturnType<typeof ladeAnsicht> | null} */ (null));
  $effect(() => {
    const hex = getHex();
    untrack(() => {
      ansicht = hex ? ladeAnsicht(name + ':' + hex, personFilter(hex)) : null;
      ansicht?.start();
    });
  });

  const eigene = useTimeline(() => {
    const hex = getHex();
    return hex
      ? [
          { kinds: [0, 10015], authors: [hex] },
          { kinds: [30000], authors: [hex], '#d': ['communities'] }
        ]
      : null;
  });
  const gesund = useTimeline(() =>
    getHex() ? [{ kinds: [0], authors: [FO_HEX], limit: 1 }] : null
  );
  /** @param {number} kind */
  const pubs = (kind) =>
    useTimeline(() => {
      const hex = getHex();
      return hex ? [{ kinds: [kind], authors: [hex] }] : null;
    });
  const materialien = pubs(30142);
  const beitraege = pubs(30023);
  const termine = pubs(31923);
  const listen = pubs(SAMMLUNG_KIND);
  // je d einmal (d ist fremde Eingabe und Schlüssel im each)
  const sammlungen = $derived(
    listen()
      .map((ev) => ({ ...sammlungKurz(ev), naddr: naddrFuer(ev) }))
      .filter((s, i, alle) => s.d && s.naddr && alle.findIndex((x) => x.d === s.d) === i)
  );

  // Die Timeline liefert neueste zuerst: das erste je Art ist das gültige.
  const k0 = $derived(eigene().find((e) => e.kind === 0));
  const k10015 = $derived(eigene().find((e) => e.kind === 10015));
  const kListe = $derived(eigene().find((e) => e.kind === 30000));
  const profil = $derived(k0 ? profilAus(k0) : null);
  const ueber = $derived(ueberAus(k0, k10015));
  // Communities außerhalb der Schlüsselliste: Namen aus ihren Profilen, fehlende in einer Abfrage nachladen.
  const fremde = $derived(
    communitySchluessel(kListe).filter((h) => !CO_SCHLUESSEL.some((c) => c.hex === h))
  );
  const fremdK0 = useTimeline(() => (fremde.length ? [{ kinds: [0], authors: fremde }] : null));
  $effect(() => {
    const hs = fremde;
    const hex = getHex();
    if (hs.length && hex)
      untrack(() =>
        ladeAnsicht('person:communities:' + hex, [
          { kinds: [0], authors: hs, limit: hs.length * 2 }
        ]).start()
      );
  });
  const namen = $derived(
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- neu je Ableitung, nie verändert
    new Map(
      fremdK0()
        .map((e) => /** @type {const} */ ([e.pubkey, profilAus(e)?.name || '']))
        .filter((x) => x[1])
    )
  );
  const cs = $derived(communitiesAus(kListe, namen));

  return {
    get stand() {
      return ansicht?.stand;
    },
    get erneut() {
      return ansicht?.start;
    },
    get k0() {
      return k0;
    },
    get profil() {
      return profil;
    },
    get ueber() {
      return ueber;
    },
    get comms() {
      return cs.comms;
    },
    get weitere() {
      return cs.weitere;
    },
    /** Relays haben geantwortet (Gesundheitsblick oder irgendein Event der Person). */
    get antwort() {
      return gesund().length > 0 || eigene().length > 0;
    },
    get materialien() {
      return materialien();
    },
    get beitraege() {
      return beitraege();
    },
    get termine() {
      return termine();
    },
    get sammlungen() {
      return sammlungen;
    }
  };
}
