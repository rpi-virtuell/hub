const kurz = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});

/** Nostr-Zeit (Sekunden) als `TT.MM.JJJJ`; ohne Zeit ''. @param {number|undefined} sek */
export const datumKurz = (sek) => (sek ? kurz.format(sek * 1000) : '');
