// Bühne der vernetzten Suche (index.html: OZ_G, OZ_WINKEL, ozBlattForm): fünf eiförmige Blätter um den Kelch.

/** Bühnenmaße: Mitte, Blattbeginn, Länge, Breite, Kelchradius, nutzbarer Bereich im Blatt. */
export const G = {
  breite: 1100,
  cx: 550,
  cy: 548,
  r0: 64,
  lang: 470,
  breit: 370,
  kelch: 130,
  w: 240,
  h: 276
};
/** Lage wie in der Grundnavigation: Material oben, dann im Uhrzeigersinn Termine, News, Communities, Personen. */
export const WINKEL = { material: 0, event: 72, news: 144, community: 216, person: 288 };

/**
 * Form eines Blatts, um `winkel` Grad gedreht: Rahmen (x, y, w, h), Pfad darin (für clip-path) und die linke obere
 * Ecke des nutzbaren Bereichs um den Schwerpunkt (sx, sy).
 * @param {number} winkel
 */
export function blattForm(winkel) {
  const h = G.breit / 2;
  const l = G.lang;
  const a = (winkel * Math.PI) / 180;
  /** @param {number[]} p */
  const dreh = (p) => [
    G.cx + p[0] * Math.cos(a) - (p[1] - G.r0) * Math.sin(a),
    G.cy + p[0] * Math.sin(a) + (p[1] - G.r0) * Math.cos(a)
  ];
  const boegen = [
    [
      [0, 0],
      [0.56 * h, -0.05 * l],
      [h, -0.28 * l],
      [h, -0.6 * l]
    ],
    [
      [h, -0.6 * l],
      [h, -0.86 * l],
      [0.44 * h, -l],
      [0, -l]
    ],
    [
      [0, -l],
      [-0.44 * h, -l],
      [-h, -0.86 * l],
      [-h, -0.6 * l]
    ],
    [
      [-h, -0.6 * l],
      [-h, -0.28 * l],
      [-0.56 * h, -0.05 * l],
      [0, 0]
    ]
  ].map((s) => s.map(dreh));
  /** @param {number[][]} p @param {number} t */
  const auf = (p, t) => {
    const u = 1 - t;
    return [0, 1].map(
      (i) =>
        u * u * u * p[0][i] +
        3 * u * u * t * p[1][i] +
        3 * u * t * t * p[2][i] +
        t * t * t * p[3][i]
    );
  };
  const pkt = boegen.flatMap((s) => Array.from({ length: 25 }, (_, k) => auf(s, k / 24)));
  let fl = 0;
  let sx = 0;
  let sy = 0;
  pkt.forEach((p, i) => {
    const q = pkt[(i + 1) % pkt.length];
    const kr = p[0] * q[1] - q[0] * p[1];
    fl += kr;
    sx += (p[0] + q[0]) * kr;
    sy += (p[1] + q[1]) * kr;
  });
  fl /= 2;
  sx /= 6 * fl;
  sy /= 6 * fl;
  const x = Math.floor(Math.min(...pkt.map((p) => p[0]))) - 4;
  const y = Math.floor(Math.min(...pkt.map((p) => p[1]))) - 4;
  const w = Math.ceil(Math.max(...pkt.map((p) => p[0]))) + 4 - x;
  const hh = Math.ceil(Math.max(...pkt.map((p) => p[1]))) + 4 - y;
  /** @param {number[]} p */
  const f = (p) => (p[0] - x).toFixed(1) + ' ' + (p[1] - y).toFixed(1);
  const d =
    'M' +
    f(boegen[0][0]) +
    boegen.map((s) => ' C' + f(s[1]) + ' ' + f(s[2]) + ' ' + f(s[3])).join('') +
    ' Z';
  return { x, y, w, h: hh, d, sx: sx - x - G.w / 2, sy: sy - y - G.h / 2 };
}
