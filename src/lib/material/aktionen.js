// Was der Lizenzstand erlaubt (index.html: lizenzAktionen; docs/daten.md „Verbraucher: Material-Detail“).

export const ANMELDUNG = 'geht nach der Anmeldung';
export const NUR_OFFEN = 'nur mit offener Lizenz';

/**
 * Die Aktionen in fester Reihenfolge, alle in einer Reihe. Weiterbearbeiten und Sammeln gehen nur mit
 * offener Lizenz; sie bleiben sichtbar und nennen den Grund. Empfehlen ist keine Nachnutzung und geht bei
 * jeder Lizenz. Was signiert, ist ohne Anmeldung ausgegraut.
 * @param {'offen'|'geschuetzt'|'unbekannt'} stand
 * @param {boolean} [angemeldet] mit Schlüssel, der signieren kann
 * @returns {{ id: 'empfehlen'|'weiter'|'sammlung'|'gefaellt'|'kopieren', label: string, grund: string }[]}
 *   `grund` leer heißt: geht.
 */
export function lizenzAktionen(stand, angemeldet = false) {
  const offen = stand === 'offen';
  const an = angemeldet ? '' : ANMELDUNG;
  return [
    { id: 'empfehlen', label: 'In Communities empfehlen', grund: an },
    { id: 'weiter', label: 'Weiterbearbeiten', grund: offen ? an : NUR_OFFEN },
    { id: 'sammlung', label: 'Zur Sammlung hinzufügen', grund: offen ? an : NUR_OFFEN },
    { id: 'gefaellt', label: 'Gefällt mir', grund: an },
    { id: 'kopieren', label: 'Link kopieren', grund: '' }
  ];
}

/** Satz zum Lizenzstand. @param {'offen'|'geschuetzt'|'unbekannt'} stand @param {string} lizenz */
export function lizenzSatz(stand, lizenz) {
  if (stand === 'offen')
    return 'Offen lizenziert: Du kannst es weiterbearbeiten, in Sammlungen aufnehmen und in Communities empfehlen.';
  if (stand === 'geschuetzt')
    return 'Geschützt: Du kannst es ansehen, verlinken und in Communities empfehlen; Weiterbearbeiten und Sammeln gehen nur mit offener Lizenz.';
  return lizenz
    ? 'Lizenz nicht erkannt: Bis das geklärt ist, gilt es als geschützt.'
    : 'Lizenz nicht angegeben: Bis das geklärt ist, gilt es als geschützt.';
}
