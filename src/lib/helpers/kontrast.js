// WCAG-Kontrast zweier Hex-Farben, übertragen aus tests/helfer.ts des Prototyps.

/** @param {string} hex */
function lum(hex) {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/**
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function contrast(a, b) {
  if (!a || !b) return 0;
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
