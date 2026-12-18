// Aus edufeed-app src/lib/stores/accounts.svelte.js (Stand 07fac479e), gekürzt für rpi-virtuell.
// Ohne AccountManager und ohne Speichern (ADR-0021): ein Konto je Tab, der private Schlüssel nur im
// Arbeitsspeicher. In der Sitzung steht nur { hex, art }. Konten und Signer laden erst beim Anmelden.
import { hexAusNpub, npubFuer } from '$lib/helpers/adresse.js';
import { istHex64 } from '$lib/helpers/tags.js';

/**
 * @typedef {'erweiterung'|'schluessel'|'bunker'|'ansehen'} Art
 * @typedef {{ hex: string, npub: string, kannSignieren: boolean, art: Art }} Ich
 * @typedef {import('applesauce-signers').ISigner} Signer
 */

const SITZUNG = 'relihub-ich';
/** Wie lange nach dem Neuladen auf eine spät eingehängte Erweiterung gewartet wird. */
const ERWEITERUNG_WARTEN_MS = 3000;

/** @type {Ich | null} */
let zustand = $state.raw(null);
/** Das angemeldete Konto (applesauce-accounts) mit Signer; nur hier, nie gespeichert. @type {any} */
let konto = null;
/** Zähler gegen späte Antworten nach Ab- oder Ummeldung. */
let lauf = 0;

const erweiterungDa = () => typeof window !== 'undefined' && !!(/** @type {any} */ (window).nostr);

/** Wer angemeldet ist, oder null. */
export const ich = () => zustand;

/** Signer zum Schreiben, oder null (abgemeldet, nur ansehen, Erweiterung noch nicht da). @returns {Signer | null} */
export const signer = () => (zustand?.kannSignieren ? konto : null);

/** @param {string} hex @param {Art} art @param {any} neu */
function setzen(hex, art, neu) {
  if (!istHex64(hex)) throw new Error('Die Anmeldung hat nicht geklappt: kein gültiger Schlüssel.');
  wegwerfen();
  konto = neu;
  zustand = { hex, npub: npubFuer(hex), kannSignieren: !!neu, art };
  try {
    sessionStorage.setItem(SITZUNG, JSON.stringify({ hex, art }));
  } catch {
    // Sitzung gesperrt: gilt nur bis zum Neuladen
  }
}

/** Konto aus dem Arbeitsspeicher nehmen; ein Bunker schließt seine Verbindung. */
function wegwerfen() {
  lauf++;
  konto?.signer?.close?.().catch?.(() => {});
  konto = null;
}

/** Anmelden über die Browser-Erweiterung (NIP-07). */
export async function anmeldenMitErweiterung() {
  if (!erweiterungDa())
    throw new Error(
      'In diesem Browser fehlt die Erweiterung, die deinen Schlüssel verwahrt. Melde dich direkt mit deinem Schlüssel an.'
    );
  const { ExtensionAccount } = await import('applesauce-accounts/accounts');
  let neu;
  try {
    neu = await ExtensionAccount.fromExtension();
  } catch {
    throw new Error('Anmeldung abgebrochen.');
  }
  setzen(neu.pubkey, 'erweiterung', neu);
}

/**
 * Anmelden mit dem eigenen Schlüssel (`nsec`) oder seiner geschützten Fassung (`ncryptsec`, NIP-49).
 * @param {string} eingabe
 * @param {string} [passwort]
 */
export async function anmeldenMitSchluessel(eingabe, passwort = '') {
  const x = String(eingabe ?? '').trim();
  const geschuetzt = x.startsWith('ncryptsec1');
  if (!/^(nsec1[0-9a-z]{58}|ncryptsec1[0-9a-z]{20,})$/.test(x))
    throw new Error(
      'Das ist kein gültiger Schlüssel. Er beginnt mit nsec1 oder, in der geschützten Fassung, mit ncryptsec1.'
    );
  const [{ nip19 }, nip49, { SimpleAccount }] = await Promise.all([
    import('nostr-tools'),
    import('nostr-tools/nip49'),
    import('applesauce-accounts/accounts')
  ]);
  let sk = null;
  try {
    if (geschuetzt) sk = nip49.decrypt(x, String(passwort));
    else {
      const d = nip19.decode(x);
      sk = d.type === 'nsec' ? d.data : null;
    }
  } catch {
    sk = null;
  }
  if (!(sk instanceof Uint8Array) || sk.length !== 32)
    throw new Error(
      geschuetzt
        ? 'Das Passwort passt nicht zu dieser geschützten Fassung.'
        : 'Das ist kein gültiger Schlüssel.'
    );
  const neu = SimpleAccount.fromKey(sk);
  setzen(neu.pubkey, 'schluessel', neu);
}

/**
 * Anmelden über einen Bunker (NIP-46) mit `bunker://…`.
 * @param {string} uri
 * @param {{ onAuth?: (url: string) => void }} [opts] Der Bunker verlangt eine Freigabe auf seiner Seite.
 */
export async function anmeldenMitBunker(uri, { onAuth } = {}) {
  const x = String(uri ?? '').trim();
  if (!x.startsWith('bunker://')) throw new Error('Die Adresse beginnt mit bunker://');
  const [{ NostrConnectSigner }, { NostrConnectAccount }, { pool }] = await Promise.all([
    import('applesauce-signers'),
    import('applesauce-accounts/accounts'),
    import('$lib/stores/nostr-infrastructure.svelte.js')
  ]);
  NostrConnectSigner.pool = pool;
  const meins = ++lauf;
  let s;
  try {
    s = await NostrConnectSigner.fromBunkerURI(x, { onAuth: async (u) => onAuth?.(u) });
  } catch (e) {
    throw new Error('Der Bunker hat nicht geantwortet: ' + (e instanceof Error ? e.message : e));
  }
  const hex = await s.getPublicKey();
  // Inzwischen anders angemeldet oder abgemeldet: diese Verbindung nicht mehr verwenden
  if (meins !== lauf) return void s.close().catch(() => {});
  setzen(hex, 'bunker', new NostrConnectAccount(hex, s));
}

/** Nur ansehen: ein gültiger npub, signiert nie. @param {string} npub */
export function nurAnsehen(npub) {
  const x = String(npub ?? '')
    .trim()
    .toLowerCase();
  const hex = hexAusNpub(x);
  if (!hex) throw new Error('Das ist kein gültiger npub.');
  setzen(hex, 'ansehen', null);
}

export function abmelden() {
  wegwerfen();
  zustand = null;
  try {
    sessionStorage.removeItem(SITZUNG);
  } catch {
    // nichts zu löschen
  }
}

/**
 * Nach dem Neuladen: Die Erweiterung meldet sich wieder an, sobald `window.nostr` da ist.
 * Wer mit Schlüssel oder Bunker angemeldet war, sieht nur noch an und meldet sich zum Mitmachen neu an.
 */
export async function wiederherstellen() {
  /** @type {{ hex?: unknown, art?: unknown } | null} */
  let s = null;
  try {
    s = JSON.parse(sessionStorage.getItem(SITZUNG) ?? 'null');
  } catch {
    s = null;
  }
  if (!s || !istHex64(s.hex)) return;
  const hex = /** @type {string} */ (s.hex);
  const art = s.art === 'erweiterung' ? 'erweiterung' : 'ansehen';
  zustand = { hex, npub: npubFuer(hex), kannSignieren: false, art };
  if (art !== 'erweiterung') return;
  const meins = lauf;
  for (let t = 0; !erweiterungDa() && t < ERWEITERUNG_WARTEN_MS; t += 250)
    await new Promise((r) => setTimeout(r, 250));
  if (!erweiterungDa() || meins !== lauf) return;
  const [{ ExtensionAccount }, { ExtensionSigner }] = await Promise.all([
    import('applesauce-accounts/accounts'),
    import('applesauce-signers')
  ]);
  if (meins !== lauf) return;
  konto = new ExtensionAccount(hex, new ExtensionSigner());
  zustand = { hex, npub: npubFuer(hex), kannSignieren: true, art };
}
