// Pflegt die Art der Communities als Label (NIP-32, kind 1985) des ReliHub-Kontos.
// Der Hub liest diese Label (cyLabelLesen in index.html); die Handliste dort (CY, CY_ART) ist nur der Rückfall und die Quelle für den ersten Abgleich.
//
// Aufruf (ohne --send wird nichts signiert und nichts veröffentlicht):
//   deno task label stand                       Label des Kontos von den Relays lesen und zeigen
//   deno task label abgleich [--send]           Handliste aus index.html mit den Relays vergleichen, Fehlendes und Geändertes veröffentlichen
//   deno task label setze <npub> <art>… [--send]   eine Community einordnen (thema, institution, projekt; mehrere möglich)
//   deno task label entferne <npub> [--send]    das Label einer Community zurückziehen
//   deno task label konto                       mit dem Bunker verbinden und den öffentlichen Schlüssel des Kontos zeigen
//
// Signiert wird über einen Amber-Bunker. Die Verbindung steht in ~/.config/relihub/env (nie im Repo, nie im Chat):
//   RELIHUB_BUNKER_URL=<bunker>
//   RELIHUB_CLIENT_SECRET_HEX=<einmalig: openssl rand -hex 32>
// In Amber dauerhaft erlauben: Verbinden, Öffentlichen Schlüssel lesen, Event signieren für kind 1985 und kind 5.
//
// Ein Label-Event je Community: ["L", NS], je Art ein ["l", <art>, NS], Ziel als ["p", <hex>, <relay>].
// Label-Events sind nicht ersetzbar: Eine Änderung veröffentlicht erst das neue Event und zieht dann das alte per kind 5 zurück.

export const NS = 'net.rpi-virtuell.hub.community-art';   // wie LABEL_NS in index.html
export const ARTEN = ['thema', 'institution', 'projekt'];
export const RELAYS = ['wss://relay.edufeed.org', 'wss://relay-rpi.edufeed.org'];
const PAUSE_MS = 1500, WARTEN_MS = 15000;

export type Ev = { id?: string; kind: number; pubkey?: string; created_at: number; tags: string[][]; content: string; sig?: string };
export type Eintrag = { arten: string[]; name: string };
export type Schritt = { hex: string; name: string; was: 'neu' | 'ändern' | 'gleich' | 'zurückziehen'; arten: string[]; alt: string[] };

const istHex64 = (x: string) => /^[0-9a-f]{64}$/.test(x || '');
const B32 = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';

/** npub → Hex (Bech32 ohne Prüfsummenprüfung, wie npubToHex in index.html); ungültige Eingabe ergibt '' */
export function npubHex(npub: string): string {
  if (!/^npub1[02-9ac-hj-np-z]{58}$/.test(npub || '')) return '';
  let acc = 0, bits = 0, hex = '';
  for (const c of npub.slice(5, -6)) { acc = ((acc << 5) | B32.indexOf(c)) & 0xfff; bits += 5; if (bits >= 8) { bits -= 8; hex += ((acc >> bits) & 255).toString(16).padStart(2, '0'); } }
  return hex.slice(0, 64);
}

/** Hex → npub, nur für die Anzeige */
export function hexNpub(hex: string): string {
  const G = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3], d: number[] = []; let acc = 0, bits = 0;
  for (let i = 0; i < hex.length; i += 2) { acc = ((acc << 8) | parseInt(hex.slice(i, i + 2), 16)) & 0xfff; bits += 8; while (bits >= 5) { bits -= 5; d.push((acc >> bits) & 31); } }
  if (bits) d.push((acc << (5 - bits)) & 31);
  const pm = (v: number[]) => { let c = 1; for (const x of v) { const t = c >>> 25; c = ((c & 0x1ffffff) << 5) ^ x; for (let i = 0; i < 5; i++) if ((t >>> i) & 1) c ^= G[i]; } return c; };
  const h = [...'npub'].map((c) => c.charCodeAt(0)), sum = pm([...h.map((c) => c >> 5), 0, ...h.map((c) => c & 31), ...d, 0, 0, 0, 0, 0, 0]) ^ 1;
  return 'npub1' + [...d, ...[0, 1, 2, 3, 4, 5].map((i) => (sum >> (5 * (5 - i))) & 31)].map((x) => B32[x]).join('');
}

/** Arten bereinigen: nur bekannte Werte, jede einmal, in fester Reihenfolge */
export function artenRein(arten: string[]): string[] {
  return ARTEN.filter((a) => arten.includes(a));
}

/** Handliste aus index.html: Community (Hex) → Arten und Name. Quellen: CY (über CO_SCHLUESSEL und CY_HEX zum Schlüssel) und CY_ART. Einträge ohne Schlüssel oder ohne Art fehlen. */
export function handliste(html: string): Map<string, Eintrag> {
  const block = (re: RegExp) => (html.match(re) || [''])[0];
  const hexVon = new Map<string, string>();
  for (const m of block(/  const CO_SCHLUESSEL = \[[\s\S]*?\n  \];/).matchAll(/\{ id: '([\w-]+)',[^\n]*?npub: '(npub1[a-z0-9]+)'/g)) hexVon.set(m[1], npubHex(m[2]));
  for (const m of block(/  const CY_HEX = new Map\(\[[\s\S]*?\n  \]\);/).matchAll(/\[npubToHex\('(npub1[a-z0-9]+)'\), '([\w-]+)'\]/g)) hexVon.set(m[2], npubHex(m[1]));
  const je = new Map<string, Eintrag>();
  for (const m of block(/  const CY = \[[\s\S]*?\n  \];/).matchAll(/\{ id: '([\w-]+)', n: '([^']*)',[^\n]*?ty: '([\w ]*)'/g)) {
    const hex = hexVon.get(m[1]) || '', arten = artenRein(m[3].split(' '));
    if (istHex64(hex) && arten.length) je.set(hex, { arten, name: m[2] });
  }
  for (const m of block(/  const CY_ART = new Map\(\[[\s\S]*?\n  \]\);/).matchAll(/\['([0-9a-f]{64})', '([\w ]+)'\],?\s*\/\/ ([^\n]*)/g)) {
    const arten = artenRein(m[2].split(' '));
    if (arten.length) je.set(m[1], { arten, name: m[3].trim() });
  }
  return je;
}

/** Schlüssel des ReliHub-Kontos, wie er in index.html eingetragen ist ('' = noch nicht) */
export function kontoAus(html: string): string {
  const m = html.match(/const RELIHUB_KONTO = '([0-9a-f]{64})?';/);
  return (m && m[1]) || '';
}

/** Unsigniertes Label-Event für eine Community */
export function labelEvent(hex: string, arten: string[], zeit: number): Ev {
  return { kind: 1985, created_at: zeit, content: '', tags: [['L', NS], ...artenRein(arten).map((a) => ['l', a, NS]), ['p', hex, RELAYS[0]]] };
}

/** Unsigniertes Rücknahme-Event (NIP-09) für alte Label-Events */
export function ruecknahme(ids: string[], zeit: number): Ev {
  return { kind: 5, created_at: zeit, content: '', tags: [...ids.map((id) => ['e', id]), ['k', '1985']] };
}

/** Stand auf den Relays: je Community die Arten des neuesten gültigen Label-Events und die Kennungen aller noch stehenden Label-Events (neuestes zuerst) */
export function stand(events: Ev[], konto: string): Map<string, { arten: string[]; ids: string[] }> {
  const weg = new Set<string>();
  for (const ev of events) if (ev.kind === 5 && ev.pubkey === konto) ev.tags.forEach((t) => { if (t[0] === 'e' && t[1]) weg.add(t[1]); });
  const je = new Map<string, { arten: string[]; ids: string[] }>();
  const gueltig = events.filter((ev) => ev.kind === 1985 && ev.pubkey === konto && ev.id && !weg.has(ev.id) && ev.tags.some((t) => t[0] === 'L' && t[1] === NS));
  for (const ev of [...new Map(gueltig.map((ev) => [ev.id, ev])).values()].sort((a, b) => b.created_at - a.created_at)) {
    const arten = artenRein(ev.tags.filter((t) => t[0] === 'l' && t[2] === NS).map((t) => t[1]));
    for (const t of ev.tags) {
      if (t[0] !== 'p' || !istHex64(t[1])) continue;
      const alt = je.get(t[1]);
      if (alt) alt.ids.push(ev.id!); else je.set(t[1], { arten, ids: [ev.id!] });
    }
  }
  return je;
}

/** Was zu tun ist, damit die Relays den Soll-Stand tragen. `nurDiese` begrenzt den Abgleich auf einzelne Communities (setze, entferne); sonst wird auch zurückgezogen, was im Soll fehlt. */
export function plan(soll: Map<string, Eintrag>, ist: Map<string, { arten: string[]; ids: string[] }>, nurDiese?: string[]): Schritt[] {
  const schritte: Schritt[] = [], im = (hex: string) => !nurDiese || nurDiese.includes(hex);
  for (const [hex, e] of soll) {
    if (!im(hex)) continue;
    const i = ist.get(hex);
    const gleich = !!i && i.ids.length === 1 && i.arten.join(' ') === artenRein(e.arten).join(' ');
    schritte.push({ hex, name: e.name, was: !i ? 'neu' : gleich ? 'gleich' : 'ändern', arten: artenRein(e.arten), alt: i ? i.ids : [] });
  }
  for (const [hex, i] of ist) if (!soll.has(hex) && im(hex)) schritte.push({ hex, name: '', was: 'zurückziehen', arten: [], alt: i.ids });
  return schritte;
}

// ---------- ab hier Netz und Bunker; nur über die Kommandozeile ----------

function anfrage(url: string, filter: unknown[]): Promise<Ev[]> {
  return new Promise((fertig) => {
    const evs: Ev[] = []; let ws: WebSocket;
    const ende = () => { clearTimeout(t); try { ws.close(); } catch (_) { /* schon zu */ } fertig(evs); };
    const t = setTimeout(ende, WARTEN_MS);
    try { ws = new WebSocket(url); } catch (_) { clearTimeout(t); fertig(evs); return; }
    ws.onopen = () => ws.send(JSON.stringify(['REQ', 'label', ...filter]));
    ws.onmessage = (m) => { let d; try { d = JSON.parse(m.data); } catch (_) { return; } if (d[0] === 'EVENT' && d[2]) evs.push(d[2]); else if (d[0] === 'EOSE' || d[0] === 'CLOSED') ende(); };
    ws.onerror = () => ende();
  });
}

async function lesen(konto: string): Promise<Ev[]> {
  const filter = [{ kinds: [1985], authors: [konto], '#L': [NS], limit: 300 }, { kinds: [5], authors: [konto], '#k': ['1985'], limit: 300 }];
  return (await Promise.all(RELAYS.map((r) => anfrage(r, filter)))).flat();
}

function senden(url: string, ev: Ev): Promise<string> {
  return new Promise((fertig) => {
    let ws: WebSocket;
    const ende = (s: string) => { clearTimeout(t); try { ws.close(); } catch (_) { /* schon zu */ } fertig(s); };
    const t = setTimeout(() => ende('keine Antwort'), WARTEN_MS);
    try { ws = new WebSocket(url); } catch (_) { clearTimeout(t); fertig('keine Verbindung'); return; }
    ws.onopen = () => ws.send(JSON.stringify(['EVENT', ev]));
    ws.onmessage = (m) => { let d; try { d = JSON.parse(m.data); } catch (_) { return; } if (d[0] === 'OK' && d[1] === ev.id) ende(d[2] ? 'angenommen' : 'abgelehnt: ' + d[3]); };
    ws.onerror = () => ende('Fehler');
  });
}

function envLesen(): Record<string, string> {
  const pfad = Deno.env.get('RELIHUB_ENV') || `${Deno.env.get('HOME')}/.config/relihub/env`, env: Record<string, string> = {};
  let text = '';
  try { text = Deno.readTextFileSync(pfad); } catch (_) { throw new Error(`Umgebungsdatei fehlt: ${pfad} (RELIHUB_BUNKER_URL, RELIHUB_CLIENT_SECRET_HEX)`); }
  for (const z of text.split('\n')) { const m = z.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/); if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }
  return env;
}

type Signer = { getPublicKey: () => Promise<string>; signEvent: (e: Ev) => Promise<Ev> };
const mitFrist = <T>(p: Promise<T>, ms: number, was: string): Promise<T> => {
  let t: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([p, new Promise<never>((_, nein) => { t = setTimeout(() => nein(new Error(`${was}: keine Antwort nach ${ms / 1000} s (Amber am Handy offen?)`)), ms); })]).finally(() => clearTimeout(t));
};

/** Verbindet den Bunker des ReliHub-Kontos (wie der DM-Bunker im Poutník-Werkzeug); „already connected“ von Amber ist harmlos */
async function bunker(): Promise<Signer> {
  const env = envLesen(), url = env.RELIHUB_BUNKER_URL, secretHex = env.RELIHUB_CLIENT_SECRET_HEX;
  if (!url || !secretHex) throw new Error('In der Umgebungsdatei fehlen RELIHUB_BUNKER_URL oder RELIHUB_CLIENT_SECRET_HEX');
  // Die Pakete stehen als Variable, damit Tests und deno.lock sie nicht mitziehen; geladen werden sie erst beim Verbinden
  const signers = 'npm:applesauce-signers@^2.0.0', relay = 'npm:applesauce-relay@^2.0.0';
  const { NostrConnectSigner, SimpleSigner } = await import(signers);
  const { RelayPool } = await import(relay);
  const pool = new RelayPool();
  // deno-lint-ignore no-explicit-any
  (NostrConnectSigner as any).subscriptionMethod = (relays: string[], filters: unknown[]) => (pool as any).req(relays, filters);
  // deno-lint-ignore no-explicit-any
  (NostrConnectSigner as any).publishMethod = (relays: string[], event: unknown) => (pool as any).event(relays, event);
  globalThis.addEventListener('unhandledrejection', (e) => { if (/already connected/i.test(e.reason instanceof Error ? e.reason.message : String(e.reason))) e.preventDefault(); });
  const { remote, relays, secret } = NostrConnectSigner.parseBunkerURI(url);
  const s = new NostrConnectSigner({ relays, remote, signer: SimpleSigner.fromKey(secretHex) });
  try { await mitFrist(s.connect(secret), 60000, 'Bunker verbinden'); } catch (err) {
    if (!/already connected/i.test(err instanceof Error ? err.message : String(err))) throw err;
    await mitFrist(s.open(), 30000, 'Bunker öffnen');
    (s as unknown as { isConnected: boolean }).isConnected = true;
  }
  return { getPublicKey: () => mitFrist(s.getPublicKey(), 30000, 'Schlüssel lesen'), signEvent: (e) => mitFrist(s.signEvent(e) as Promise<Ev>, 90000, `Signatur kind ${e.kind}`) };
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const zeile = (s: Schritt) => `${s.was.padEnd(13)} ${hexNpub(s.hex).slice(0, 16)}…  ${s.arten.join(', ') || '–'}${s.name ? '  (' + s.name + ')' : ''}`;

async function ausfuehren(schritte: Schritt[], senden_: boolean, konto: string) {
  const offen = schritte.filter((s) => s.was !== 'gleich');
  schritte.forEach((s) => console.log(zeile(s)));
  console.log(`\n${offen.length} zu veröffentlichen, ${schritte.length - offen.length} unverändert.`);
  if (!offen.length) return;
  if (!senden_) { console.log('Probelauf: nichts signiert, nichts veröffentlicht. Mit --send wird veröffentlicht.'); return; }
  const signer = await bunker(), pk = await signer.getPublicKey();
  if (konto && pk !== konto) throw new Error('Der Bunker gehört zu einem anderen Konto als RELIHUB_KONTO in index.html. Abbruch, nichts veröffentlicht.');
  let zeit = Math.floor(Date.now() / 1000);
  for (const s of offen) {
    const evs: Ev[] = [];
    if (s.was !== 'zurückziehen') evs.push(await signer.signEvent(labelEvent(s.hex, s.arten, zeit++)));   // erst das neue Label, dann die Rücknahme der alten
    if (s.alt.length) evs.push(await signer.signEvent(ruecknahme(s.alt, zeit++)));
    for (const ev of evs) {
      const antworten = await Promise.all(RELAYS.map((r) => senden(r, ev)));
      console.log(`${s.was} ${hexNpub(s.hex).slice(0, 16)}… kind ${ev.kind}: ${RELAYS.map((r, i) => r.replace('wss://', '') + ' ' + antworten[i]).join(', ')}`);
      await pause(PAUSE_MS);
    }
  }
  if (!konto) console.log(`\nKonto des Bunkers (in index.html als RELIHUB_KONTO eintragen): ${pk}`);
}

if (import.meta.main) {
  const [befehl, ...rest] = Deno.args, mitSenden = rest.includes('--send'), args = rest.filter((a) => a !== '--send');
  const html = Deno.readTextFileSync(new URL('../index.html', import.meta.url)), konto = kontoAus(html), soll = handliste(html);
  const ist = async () => konto ? stand(await lesen(konto), konto) : new Map<string, { arten: string[]; ids: string[] }>();
  try {
    if (befehl === 'konto') {
      const pk = await (await bunker()).getPublicKey();
      console.log(`Konto des Bunkers: ${hexNpub(pk)}\nHex für RELIHUB_KONTO in index.html: ${pk}\n${konto ? (pk === konto ? 'Stimmt mit index.html überein.' : 'Weicht von index.html ab.') : 'In index.html ist noch kein Konto eingetragen.'}`);
    } else if (befehl === 'stand') {
      if (!konto) console.log('In index.html ist noch kein ReliHub-Konto eingetragen (RELIHUB_KONTO). Der Hub nutzt die Handliste.');
      const s = await ist();
      [...s].forEach(([hex, e]) => console.log(`${hexNpub(hex).slice(0, 16)}…  ${e.arten.join(', ') || '–'}${e.ids.length > 1 ? `  (${e.ids.length} Events, ältere nicht zurückgezogen)` : ''}  ${(soll.get(hex) || { name: '' }).name}`));
      console.log(`\n${s.size} Communities mit Label auf den Relays, ${soll.size} in der Handliste.`);
    } else if (befehl === 'abgleich') {
      if (!konto) console.log('Noch kein Konto in index.html: Der Probelauf zeigt, was veröffentlicht würde.\n');
      const s = await ist();
      if (mitSenden && s.size) throw new Error('Auf den Relays stehen schon Label. Die Redaktion pflegt sie auf redaktion.html; ein Abgleich aus der Handliste würde ihre Entscheidungen überschreiben. Einzelne Änderungen: setze oder entferne.');
      await ausfuehren(plan(soll, s), mitSenden, konto);
    } else if (befehl === 'setze' || befehl === 'entferne') {
      const hex = npubHex(args[0] || ''), arten = artenRein(args.slice(1));
      if (!istHex64(hex) || (befehl === 'setze' && !arten.length)) throw new Error(`Aufruf: deno task label ${befehl} <npub>${befehl === 'setze' ? ' <' + ARTEN.join('|') + '>…' : ''} [--send]`);
      const ziel = new Map<string, Eintrag>(befehl === 'setze' ? [[hex, { arten, name: (soll.get(hex) || { name: '' }).name }]] : []);
      await ausfuehren(plan(ziel, await ist(), [hex]), mitSenden, konto);
    } else {
      console.log('Aufruf: deno task label stand | abgleich [--send] | setze <npub> <art>… [--send] | entferne <npub> [--send] | konto');
    }
  } catch (err) {
    console.error('Fehler: ' + (err instanceof Error ? err.message : String(err)));
    Deno.exit(1);
  }
  Deno.exit(0);
}
