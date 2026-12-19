import { zeitWert } from './tags.js';

const kurz = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});

/** Nostr-Zeit (Sekunden) als `TT.MM.JJJJ`; ohne Zeit ''. @param {number|undefined} sek */
export const datumKurz = (sek) => (zeitWert(sek) ? kurz.format(zeitWert(sek) * 1000) : '');

const lang = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });

/** Nostr-Zeit (Sekunden) als `4. Dezember 2026`; ohne Zeit ''. @param {number|undefined} sek */
export const datumLang = (sek) => (zeitWert(sek) ? lang.format(zeitWert(sek) * 1000) : '');
