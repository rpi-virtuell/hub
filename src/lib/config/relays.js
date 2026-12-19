// Die einzigen Relays, von denen gelesen wird (docs/daten.md).
export const RELAYS = [
  'wss://relay.edufeed.org',
  'wss://relay-rpi.edufeed.org',
  'wss://amb-relay.edufeed.org'
];
// Nur lesend, sparsam, ohne private und versteckte Gruppen (Übergabe, Regel 7).
export const GRUPPEN_RELAY = 'wss://groups.edufeed.org';
// Binnen dieser Zeit fragt dieselbe Ansicht nicht erneut (Schutz vor der Relay-Sperre).
export const RETRY_MS = 60_000;
