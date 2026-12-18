import { zeitWert } from './tags.js';

const kurz = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});

/** Nostr-Zeit (Sekunden) als `TT.MM.JJJJ`; ohne Zeit ''. @param {number|undefined} sek */
export const datumKurz = (sek) => (zeitWert(sek) ? kurz.format(zeitWert(sek) * 1000) : '');
