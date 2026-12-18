// Daten einer Person (index.html: prOpen) für die Profilseite und die Kontakt-Voransicht:
// eine Abfrage `person:<hex>`; beide Seiten teilen sie, binnen einer Minute fragt die zweite nicht erneut.
import { untrack } from 'svelte';
import { FO_HEX } from '$lib/config/quellen.js';
import { profilAus } from '$lib/helpers/profil.js';
import { ladeAnsicht } from '$lib/stores/datenstand.svelte.js';
import { useTimeline } from '$lib/stores/timeline.svelte.js';
import { mitgliedschaften, personFilter, ueberAus, weitereCommunities } from './logik.js';

/**
 * @param {() => string | null | undefined} getHex gültiger Hex-Schlüssel oder null
 * @param {{ name?: string, mehr?: (hex: string) => import('nostr-tools').Filter[] }} [opts]
 *   eigene Ansicht mit weiteren Filtern in derselben Abfrage (das eigene Profil)
 */
export function usePerson(getHex, { name = 'person', mehr = () => [] } = {}) {
  let ansicht = $state.raw(/** @type {ReturnType<typeof ladeAnsicht> | null} */ (null));
  $effect(() => {
    const hex = getHex();
    untrack(() => {
      ansicht = hex ? ladeAnsicht(name + ':' + hex, [...personFilter(hex), ...mehr(hex)]) : null;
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
      return hex ? [{ kinds: [kind], authors: [hex], limit: 10 }] : null;
    });
  const materialien = pubs(30142);
  const beitraege = pubs(30023);
  const termine = pubs(31923);

  // Die Timeline liefert neueste zuerst: das erste je Art ist das gültige.
  const k0 = $derived(eigene().find((e) => e.kind === 0));
  const k10015 = $derived(eigene().find((e) => e.kind === 10015));
  const kListe = $derived(eigene().find((e) => e.kind === 30000));
  const profil = $derived(k0 ? profilAus(k0) : null);
  const ueber = $derived(ueberAus(k0, k10015));
  const comms = $derived(mitgliedschaften(kListe).filter((c) => c.hex !== getHex()));
  const weitere = $derived(weitereCommunities(kListe));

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
      return comms;
    },
    get weitere() {
      return weitere;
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
    }
  };
}
