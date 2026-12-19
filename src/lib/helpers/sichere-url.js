/** Adressen aus fremden Events nur mit http(s); javascript:, data: und Relatives werden ''. */
export const sichereUrl = (/** @type {unknown} */ u) =>
  typeof u === 'string' && /^https?:\/\//i.test(u) ? u : '';
