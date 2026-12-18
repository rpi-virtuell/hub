// Was der Lizenzstand erlaubt (index.html: lizenzAktionen; docs/daten.md „Verbraucher: Material-Detail“).

export const ANMELDUNG = 'geht nach der Anmeldung';
export const NUR_OFFEN = 'nur mit offener Lizenz';

/**
 * Die sechs Aktionen in fester Reihenfolge. Ohne offene Lizenz gehen die ersten drei nicht; sie bleiben
 * sichtbar und nennen den Grund. Was Anmeldung braucht, ist bis dahin ebenfalls ausgegraut.
 * @param {'offen'|'geschuetzt'|'unbekannt'} stand
 * @returns {{ id: 'schreibtisch'|'weiter'|'sammlung'|'ansehen'|'kopieren'|'empfehlen', label: string, grund: string }[]}
 *   `grund` leer heißt: geht.
 */
export function lizenzAktionen(stand) {
  const offen = stand === 'offen';
  return [
    {
      id: 'schreibtisch',
      label: 'Auf den Schreibtisch holen',
      grund: offen ? ANMELDUNG : NUR_OFFEN
    },
    {
      id: 'weiter',
      label: 'In der Community weiterbearbeiten',
      grund: offen ? ANMELDUNG : NUR_OFFEN
    },
    { id: 'sammlung', label: 'Zur Sammlung hinzufügen', grund: offen ? '' : NUR_OFFEN },
    { id: 'ansehen', label: 'Ansehen', grund: '' },
    { id: 'kopieren', label: 'Link kopieren', grund: '' },
    { id: 'empfehlen', label: 'Empfehlen', grund: ANMELDUNG }
  ];
}

/** Satz zum Lizenzstand. @param {'offen'|'geschuetzt'|'unbekannt'} stand @param {string} lizenz */
export function lizenzSatz(stand, lizenz) {
  if (stand === 'offen')
    return 'Offen lizenziert: Du kannst es auf den Schreibtisch holen, in der Community weiterbearbeiten und in Sammlungen aufnehmen.';
  if (stand === 'geschuetzt')
    return 'Geschützt: Du kannst es ansehen, verlinken und empfehlen; Weiterbearbeiten und Sammeln gehen nur mit offener Lizenz.';
  return lizenz
    ? 'Lizenz nicht erkannt: Bis das geklärt ist, gilt es als geschützt.'
    : 'Lizenz nicht angegeben: Bis das geklärt ist, gilt es als geschützt.';
}
