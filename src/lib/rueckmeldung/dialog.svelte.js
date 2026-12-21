// Ein Rückmeldeformular für die ganze Seite (im Layout); Fuß und Fehlerseite öffnen es hier.
import { ich } from '$lib/stores/ich.svelte.js';
import { anmeldeDialog } from '$lib/anmeldung/dialog.svelte.js';

export const rueckmeldung = $state({ offen: false, fehler: '' });

/** Öffnet das Formular; ohne Schlüssel erst die Anmeldung. @param {string} [fehler] */
export function rueckmeldungOeffnen(fehler = '') {
  if (!ich()?.kannSignieren) return void (anmeldeDialog.offen = true);
  rueckmeldung.fehler = fehler;
  rueckmeldung.offen = true;
}
