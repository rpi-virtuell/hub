// Werkzeug für die Label der Communities (tools/community-label.ts): reine Funktionen, ohne Netz und ohne Bunker
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { ARTEN, artenRein, handliste, hexNpub, kontoAus, labelEvent, NS, npubHex, plan, ruecknahme, stand } from '../tools/community-label.ts';

const html = Deno.readTextFileSync(new URL('../index.html', import.meta.url));
const KONTO = 'f0'.repeat(32), A = 'a0'.repeat(32), B = 'b0'.repeat(32), C = 'c0'.repeat(32);

Deno.test('Community-Label: Namensraum und Arten wie im Hub, Handliste aus index.html', () => {
  assert(html.includes(`const LABEL_NS = '${NS}', CY_ARTEN = [${ARTEN.map((a) => `'${a}'`).join(', ')}];`), 'Namensraum oder Arten weichen vom Hub ab');
  assertEquals(kontoAus(html), (html.match(/const RELIHUB_KONTO = '([0-9a-f]{64})?';/) || [])[1] || '');
  const soll = handliste(html);
  assert(soll.size >= 20, 'Handliste zu kurz: ' + soll.size);
  assert([...soll].every(([hex, e]) => /^[0-9a-f]{64}$/.test(hex) && e.arten.length > 0 && e.arten.every((a) => ARTEN.includes(a)) && e.name), 'Eintrag ohne Schlüssel, Art oder Namen');
  assertEquals([...soll.values()].filter((e) => e.arten.length > 1).map((e) => e.name).sort(), ['Konfiarbeit EKD', 'KuRU & Schuldek.de', 'relilab'], 'Mehrfachzuordnung');
  assertEquals(soll.get('9b1d54456e3613f220d01673bda10a5035cc9d36bf3aa5382e991203ee5d9ecb'), { arten: ['institution'], name: 'Comenius-Institut' });
});

Deno.test('Community-Label: npub hin und zurück, Arten bereinigt', () => {
  const npub = hexNpub(A);
  assertEquals(npubHex(npub), A); assertEquals(npubHex('npub1kaputt'), ''); assertEquals(npubHex(''), '');
  assertEquals(artenRein(['projekt', 'unsinn', 'thema', 'thema']), ['thema', 'projekt']);
});

Deno.test('Community-Label: Event, Stand und Plan', () => {
  const ev = labelEvent(A, ['institution', 'thema'], 100);
  assertEquals(ev, { kind: 1985, created_at: 100, content: '', tags: [['L', NS], ['l', 'thema', NS], ['l', 'institution', NS], ['p', A, 'wss://relay.edufeed.org']] });
  assertEquals(ruecknahme(['x', 'y'], 5), { kind: 5, created_at: 5, content: '', tags: [['e', 'x'], ['e', 'y'], ['k', '1985']] });
  const lab = (id: string, pk: string, zeit: number, arten: string[], ziel: string) => ({ ...labelEvent(ziel, arten, zeit), id, pubkey: pk });
  const evs = [lab('1', KONTO, 10, ['thema'], A), lab('2', KONTO, 20, ['thema', 'institution'], A), lab('2', KONTO, 20, ['thema', 'institution'], A), lab('3', 'e0'.repeat(32), 30, ['projekt'], A), lab('4', KONTO, 40, ['projekt'], B), { ...ruecknahme(['4'], 50), id: '5', pubkey: KONTO }, lab('6', KONTO, 60, ['projekt'], C)];
  const ist = stand(evs, KONTO);
  assertEquals([...ist], [[C, { arten: ['projekt'], ids: ['6'] }], [A, { arten: ['thema', 'institution'], ids: ['2', '1'] }]], 'neuestes zählt, Doppelte vom zweiten Relay einmal, fremde und zurückgezogene nicht');
  const soll = new Map([[A, { arten: ['thema', 'institution'], name: 'a' }], [B, { arten: ['thema'], name: 'b' }]]);
  assertEquals(plan(soll, ist).map((s) => [s.was, s.hex, s.alt]), [['ändern', A, ['2', '1']], ['neu', B, []], ['zurückziehen', C, ['6']]], 'alte Events aufräumen, Fehlendes anlegen, Überzähliges zurückziehen');
  assertEquals(plan(new Map([[C, { arten: ['projekt'], name: 'c' }]]), ist, [C]).map((s) => s.was), ['gleich']);
  assertEquals(plan(new Map(), ist, [A]).map((s) => [s.was, s.alt]), [['zurückziehen', ['2', '1']]], 'entferne betrifft nur die genannte Community');
});

Deno.test('Community-Label: ohne --send wird nichts signiert, Bunker nur aus der Umgebungsdatei', () => {
  const q = Deno.readTextFileSync(new URL('../tools/community-label.ts', import.meta.url));
  assert(/if \(!senden_\) \{ console\.log\('Probelauf: nichts signiert, nichts veröffentlicht\./.test(q) && q.indexOf('if (!senden_)') < q.indexOf('const signer = await bunker()'), 'Probelauf steht nicht vor dem Bunker');
  assert(/\.config\/relihub\/env/.test(q) && !/nsec1|bunker:\/\//.test(q), 'Schlüssel oder Bunker-Link im Werkzeug');
  assert(/if \(import\.meta\.main\)/.test(q) && /await import\(signers\)/.test(q) && !/import\('npm:/.test(q) && !/^import .*npm:/m.test(q), 'Netz und Bunker nur über die Kommandozeile');
  assert(/pk !== konto\) throw new Error/.test(q), 'fremdes Konto bricht ab');
});
