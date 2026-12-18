// Aus index.html (lizenzLabel, lizenzStand), Regeln in docs/daten.md „Lizenzregel“.

/**
 * Lizenzadresse als Kürzel (`CC BY-SA 4.0`, `CC0 (Public Domain)`, `CC BY 3.0 DE`);
 * Unbekanntes bleibt die Adresse, leer bleibt ''.
 * @param {unknown} url
 */
export function lizenzLabel(url) {
  const roh = String(url || '').trim();
  if (!roh) return '';
  const u = roh
    .toLowerCase()
    .replace(/\/+$/, '')
    .replace(/\/(legalcode|deed)(\.[a-z]{2})?$/, '')
    .replace(/\/+$/, '');
  if (/creativecommons\.org\/publicdomain\/zero\//.test(u + '/')) return 'CC0 (Public Domain)';
  if (/creativecommons\.org\/publicdomain\/mark\//.test(u + '/')) return 'Public Domain';
  const cc = u.match(/creativecommons\.org\/licenses\/([a-z-]+)\/(\d+\.\d+)(?:\/([a-z]{2}))?$/);
  if (cc) return `CC ${cc[1].toUpperCase()} ${cc[2]}${cc[3] ? ' ' + cc[3].toUpperCase() : ''}`;
  if (/wikipedia\.org\/wiki\/urheberrecht/.test(u)) return 'Urheberrechtlich geschützt';
  if (/unsplash\./.test(u)) return 'Unsplash';
  if (/pixabay\./.test(u)) return 'Pixabay';
  if (/canva\./.test(u)) return 'Canva';
  if (/opensource\.org\/licenses\/mit$/.test(u)) return 'MIT';
  return roh;
}

/**
 * `offen` (CC0, PDM, CC BY, CC BY-SA), `geschuetzt` (NC/ND, Urheberrecht, Bildportale)
 * oder `unbekannt` (gilt als geschützt).
 * @param {unknown} url
 * @returns {'offen'|'geschuetzt'|'unbekannt'}
 */
export function lizenzStand(url) {
  const u = String(url || '')
    .trim()
    .toLowerCase();
  if (!u) return 'unbekannt';
  if (/creativecommons\.org\/publicdomain\/(zero|mark)\//.test(u + '/')) return 'offen';
  const cc = u.match(/creativecommons\.org\/licenses\/([a-z-]+)\//);
  if (cc)
    return /^(by|by-sa)$/.test(cc[1]) ? 'offen' : /nc|nd/.test(cc[1]) ? 'geschuetzt' : 'unbekannt';
  if (/wikipedia\.org\/wiki\/urheberrecht|unsplash\.|pixabay\.|canva\./.test(u))
    return 'geschuetzt';
  return 'unbekannt';
}

/**
 * Ampel der Lizenzpille: `gruen` (CC0, PDM, CC BY, CC BY-SA), `orange` (andere CC), `rot` (Urheberrecht,
 * Bildportale), sonst '' (ohne Ampel, Farbe nach lizenzStand).
 * @param {unknown} url
 * @returns {''|'gruen'|'orange'|'rot'}
 */
export function lizenzAmpel(url) {
  const u = String(url || '')
    .trim()
    .toLowerCase();
  if (!u) return '';
  if (/creativecommons\.org\/publicdomain\/(zero|mark)\//.test(u + '/')) return 'gruen';
  const cc = u.match(/creativecommons\.org\/licenses\/([a-z-]+)\//);
  if (cc) return /^(by|by-sa)$/.test(cc[1]) ? 'gruen' : 'orange';
  return /wikipedia\.org\/wiki\/urheberrecht|unsplash\.|pixabay\.|canva\./.test(u) ? 'rot' : '';
}
