// Aus index.html (mdSeite). Sicherheitsregel in docs/daten.md: Inhalte vom Relay sind fremder Text.
// Jede Zeile wird zuerst maskiert, erst danach entsteht Auszeichnung; href und src nur über sichereUrl.
import { sichereUrl } from './sichere-url.js';

/** @param {string} s */
const esc = (s) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      /** @type {Record<string, string>} */ ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      })[c]
  );

/**
 * Markdown der Seiten und Beiträge als HTML: Überschriften eine Stufe tiefer, Absätze, Listen,
 * Zitate, Fett, Kursiv, Code, Trennlinie. Keine Tabellen, rohes HTML bleibt maskiert.
 * Die einzige Quelle für `{@html}`.
 * @param {unknown} src
 * @returns {string}
 */
export function mdSeite(src) {
  if (!src) return '';
  /** @type {string[]} */
  const teile = []; // Bilder als Platzhalter, damit die Link-Regel sie nicht erfasst
  /** Maskierte Adresse aus dem Text zurück in Klartext, dann geprüft und einmal maskiert. @param {string} u */
  const adresse = (u) =>
    sichereUrl(
      u.replace(
        /&(amp|lt|gt|quot|#39);/g,
        (_m, e) =>
          /** @type {Record<string, string>} */ ({
            amp: '&',
            lt: '<',
            gt: '>',
            quot: '"',
            '#39': "'"
          })[e]
      )
    );
  /** @param {string} t */
  const format = (t) =>
    t
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/\*([^*\s][^*]*?)\*/g, '<i>$1</i>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  /** @param {string} html */
  const platz = (html) => {
    teile.push(html);
    return '\uE000' + (teile.length - 1) + '\uE000';
  };
  // Bilder und Links werden Platzhalter, bevor Fett, Kursiv und Code laufen: sonst griffe die
  // Auszeichnung in die Adresse. Begrenzte Längen halten lange Zeilen aus [ schnell.
  /** @param {string} t */
  const inline = (t) => {
    t = t.replace(/!\[([^\]\n]{0,300})\]\(([^)\s]{1,2000})\)/g, (_m, alt, u) => {
      const ok = adresse(u);
      return platz(
        ok
          ? `<figure><img loading="lazy" alt="${alt}" src="${esc(ok)}"></figure>`
          : `<span class="img-fehlt">Bild: ${alt}</span>`
      );
    });
    t = t.replace(/\[([^\]\n]{1,300})\]\(([^)\s]{1,2000})\)/g, (_m, text, u) => {
      const ok = adresse(u);
      return ok
        ? platz(
            `<a href="${esc(ok)}" target="_blank" rel="noopener noreferrer">${format(text)}</a>`
          )
        : text;
    });
    return format(t).replace(/\uE000(\d+)\uE000/g, (_m, i) => teile[+i] ?? '');
  };
  /** @type {string[]} */
  const out = [];
  let art = '';
  /** @type {string[]} */
  let puffer = [];
  const schliessen = () => {
    if (puffer.length) {
      const z = puffer.map((p) => p.trim());
      if (art === 'ul' || art === 'ol')
        out.push(`<${art}>` + z.map((p) => `<li>${inline(p)}</li>`).join('') + `</${art}>`);
      else if (art === 'bq') out.push('<blockquote>' + inline(z.join(' ')) + '</blockquote>');
      else {
        const h = inline(z.join(' '));
        out.push(h.includes('<figure') ? `<div>${h}</div>` : `<p>${h}</p>`);
      }
    }
    puffer = [];
    art = '';
  };
  for (const roh of String(src)
    .replace(/[\r\uE000]/g, '')
    .split('\n')) {
    const z = esc(roh);
    let m;
    if (!z.trim()) {
      schliessen();
      continue;
    }
    if ((m = z.match(/^(#{1,4}) +(.+)$/))) {
      schliessen();
      const n = m[1].length + 1;
      out.push(`<h${n}>${inline(m[2].trim())}</h${n}>`);
      continue;
    }
    if (/^ {0,3}-{3,} *$/.test(z)) {
      schliessen();
      out.push('<hr>');
      continue;
    }
    let neu = 'p';
    let text = z;
    if ((m = z.match(/^[-*] +(.*)$/))) [neu, text] = ['ul', m[1]];
    else if ((m = z.match(/^\d+\. +(.*)$/))) [neu, text] = ['ol', m[1]];
    else if ((m = z.match(/^&gt; ?(.*)$/))) [neu, text] = ['bq', m[1]];
    if (neu !== art) schliessen();
    art = neu;
    puffer.push(text);
  }
  schliessen();
  return out.join('');
}
