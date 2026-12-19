// Feste Quellen aus dem Prototyp (index.html: CO_SCHLUESSEL, KAL_QUELLEN, PERSONEN_LISTE, FO_NPUB, RV_NEWS, RT_SRC, MT_POOL).
// Im Code steht nur der npub; der Hex-Schlüssel wird beim Laden daraus gebildet.
import { nip19 } from 'nostr-tools';

/** @param {string} npub @returns {string} */
const hex = (npub) => /** @type {string} */ (nip19.decode(npub).data);

/** Schaufenster-Schlüssel FOERBICO (hat keine Community, ADR-0027). */
export const FO_NPUB = 'npub1tgftg8kptdrxxg0g3sm3hckuglv3j0uu3way4vylc5qyt0f44m0s3gun6e';
export const FO_HEX = hex(FO_NPUB);

/**
 * Die fünf Hub-Communities. `pool`: ihr Katalog ist zugleich der Materialpool;
 * `eigene`: Schaufenster-Schlüssel ohne Community (Grundschicht sind seine eigenen Events).
 * @type {{ id: string, name: string, npub: string, hex: string, pool?: boolean, eigene?: boolean }[]}
 */
export const CO_SCHLUESSEL = [
  {
    id: 'rpi-virtuell',
    name: 'rpi-virtuell',
    npub: 'npub14esenw6rt4c2pmxwvyey4jqw0sjdahetq6qvh5lffxp7w4thg63ql480z2',
    pool: true
  },
  {
    id: 'relilab',
    name: 'relilab',
    npub: 'npub1fpcxaz2wvjl90gjs60x37ny2pa5u4yqfx7fklz73rgfjnnfujl3sr2fxgk'
  },
  {
    id: 'religlobal',
    name: 'reliGlobal',
    npub: 'npub12atlgghwe2qwkps9sgm9z4je825hskh47ef7kc28zzgn5tztgtyqyveeqs'
  },
  {
    id: 'alpika-gs',
    name: 'ALPIKA Grundschule',
    npub: 'npub10gyagq3eev0vcnqks69gewz22kvpe2989c5zua88huarjwwl04dqdzrmzr'
  },
  { id: 'oercommunity', name: 'FOERBICO', npub: FO_NPUB, eigene: true }
].map((c) => ({ ...c, hex: hex(c.npub) }));

/** relilab: ein `h`-Tag mit diesem Schlüssel macht einen Termin zum Laborformat. */
export const RL_HEX = /** @type {string} */ (CO_SCHLUESSEL.find((c) => c.id === 'relilab')?.hex);

/**
 * Feste Quellen des Fortbildungskalenders. Der Schlüssel der ptz-Termine fehlt mit Absicht
 * (persönlicher Schlüssel); sie kommen über den `h`-Filter der Hub-Communities.
 * @type {{ npub: string, hex: string, name: string, logik: 'labor'|'institut' }[]}
 */
export const KAL_QUELLEN = /** @type {const} */ ([
  ['npub17mq54dad6ewkrnunzx5xs4t4c0edur99gz7ymhu3dam0pz034fpsxjqk3d', 'relilab.org', 'labor'],
  ['npub1lde034983zllh2nhe48lt60q6p3a6lsxn0g90uemhg0906jsnzesh5vz8y', 'relilab-impuls', 'labor'],
  ['npub1fpcxaz2wvjl90gjs60x37ny2pa5u4yqfx7fklz73rgfjnnfujl3sr2fxgk', 'relilab', 'labor'],
  ['npub14esenw6rt4c2pmxwvyey4jqw0sjdahetq6qvh5lffxp7w4thg63ql480z2', 'rpi-virtuell', 'institut'],
  ['npub12atlgghwe2qwkps9sgm9z4je825hskh47ef7kc28zzgn5tztgtyqyveeqs', 'reliGlobal', 'institut'],
  [
    'npub10gyagq3eev0vcnqks69gewz22kvpe2989c5zua88huarjwwl04dqdzrmzr',
    'ALPIKA Grundschule',
    'institut'
  ],
  ['npub1vkn99j7kufchmgcly98lg9uexfste9epxe6jhgdt20wn4adzrvpqxhac4w', 'KPH Wien/NÖ', 'institut'],
  ['npub1wak8hljj3szpe5g3fmak6jqspvhyn4867flrq8anlq7xfg5xjn6qtmtpsw', 'RPI EKKW/EKHN', 'institut'],
  [
    'npub10dxgwerwfmjsyu9lq97pxdu4q0w3efycykhv3a9j2ut7y5l4xhkqyclpt8',
    'KuRU & Schuldek.de',
    'institut'
  ],
  [
    'npub1jt62efpmw02uuj58fqzgss2nxe2wvsjx48x6etvdrpa4prtp8l2s0zld3w',
    'Konfiarbeit EKD',
    'institut'
  ],
  [
    'npub1vsnck0crdcjdczggrlp7ng7tn6fawpdauts2wdwetsnh8s7dkcqsumc7zj',
    'Friedenspädagogik',
    'institut'
  ],
  [
    'npub12g780vegprsdangl7ypfhjqf7rytwuws5ka4wwd6trexcjea007qqlu3mw',
    'bildung-kirchen.de',
    'institut'
  ],
  [
    'npub12j35qpeve33929kg64etvw9g9rzms4c8g5gnqta58yhjdc6wryfse3phmu',
    'rpi-virtuell (Kalender)',
    'institut'
  ],
  [FO_NPUB, 'FOERBICO', 'institut']
]).map(([npub, name, logik]) => ({ npub, hex: hex(npub), name, logik }));

/** Quelle eines Absenders oder undefined. */
export const KAL_HEX = new Map(KAL_QUELLEN.map((q) => [q.hex, q]));

/** Die Termin-Quellen von relilab (früher RT_SRC; die festen Farben entfallen). */
export const RT_SRC = KAL_QUELLEN.filter((q) => q.logik === 'labor');

/**
 * Personen-Liste (kind 30000, d=personen): angenommen nur vom Schaufenster-Schlüssel oder vom
 * Community-Schlüssel rpi-virtuell; liegen beide vor, gewinnt das neuere created_at.
 */
export const PERSONEN_LISTE = {
  d: 'personen',
  autoren: [FO_HEX, /** @type {string} */ (CO_SCHLUESSEL.find((c) => c.id === 'rpi-virtuell')?.hex)]
};

/** News-Redaktion rpi-virtuell (der Schlüssel hat kein Profil, der Name steht im Code). */
export const RV_NEWS_NAME = 'rpi-virtuell';
export const RV_NEWS_NPUB = 'npub12jguyxp6sdanpafe3mjelezm7dtlzuxqwc4qczdkr260azqqsstq05rr6j';
export const RV_NEWS_HEX = hex(RV_NEWS_NPUB);

/** Eingebettete Seite des Materialpools unter /material. */
export const MT_POOL = 'https://material.rpi-virtuell.net/';
