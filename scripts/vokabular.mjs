// Erzeugt src/lib/config/vokabular.js: deutsche Bezeichnungen der KIM-Vokabulare, mit der App ausgeliefert,
// damit Besucher keine Anfrage an w3id.org schicken. Neu erzeugen: node scripts/vokabular.mjs
import { writeFileSync } from 'node:fs';

const QUELLEN = [
  'https://w3id.org/kim/hcrt/scheme.json',
  'https://w3id.org/kim/hochschulfaechersystematik/scheme.json',
  'https://w3id.org/kim/educationalLevel/index.json',
  'https://w3id.org/kim/schulfaecher/index.json'
];

const map = {};
const lauf = (cs) => {
  for (const c of cs ?? []) {
    const de = c.prefLabel?.de;
    if (c.id && de) map[c.id.replace(/^http:/, 'https:')] = de;
    lauf(c.narrower);
  }
};
for (const url of QUELLEN) {
  const r = await fetch(url, { headers: { accept: 'application/json' } });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  lauf((await r.json()).hasTopConcept);
}
const sortiert = Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(
  'src/lib/config/vokabular.js',
  '// Erzeugt von scripts/vokabular.mjs aus den KIM-Vokabularen (hcrt, Hochschulfächersystematik,\n' +
    '// Bildungsstufe, Schulfächer). Nicht von Hand ändern.\n' +
    '/** @type {Record<string, string>} Konzept-URI (https) → deutsche Bezeichnung */\n' +
    'export const VOKABULAR = ' +
    JSON.stringify(sortiert, null, 2) +
    ';\n'
);
console.log(Object.keys(sortiert).length, 'Bezeichnungen');
