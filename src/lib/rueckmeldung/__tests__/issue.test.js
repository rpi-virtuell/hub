import { describe, expect, it } from 'vitest';
import { REPO, issueLink, issueVorlage, kontextAus } from '../issue.js';

describe('issueVorlage', () => {
  it('baut ein kind 1621 auf das Repo, an alle Maintainer', () => {
    const v = issueVorlage({
      betreff: ' Knopf hängt ',
      text: 'x',
      art: 'fehler',
      kontext: '- Pfad: `/a`'
    });
    expect(v.kind).toBe(1621);
    expect(v.tags).toContainEqual(['a', REPO.koordinate, REPO.relays[0]]);
    // die Ankündigung auf den Grasp-Relays, sonst lehnen sie Issues von Nicht-Maintainern ab
    expect(v.tags).toContainEqual([
      'a',
      '30617:3c35fc4a95a306b4ca418d678d03c91376a759d4078043436d11095efa5a25c9:reli-hub',
      REPO.relays[0]
    ]);
    for (const pk of REPO.maintainer) expect(v.tags).toContainEqual(['p', pk, REPO.relays[0]]);
    expect(v.tags).toContainEqual(['subject', 'Knopf hängt']);
    expect(v.tags).toContainEqual(['t', 'bug']);
    expect(v.tags).toContainEqual(['t', 'in-app-report']);
    expect(v.content).toBe('x\n\n---\n- Pfad: `/a`');
  });

  it('eine Idee trägt feature', () => {
    const v = issueVorlage({ betreff: 'a', text: 'b', art: 'idee', kontext: '' });
    expect(v.tags).toContainEqual(['t', 'feature']);
  });

  it('wirft ohne Betreff', () => {
    expect(() => issueVorlage({ betreff: '  ', text: 'b', art: 'fehler', kontext: '' })).toThrow();
  });
});

describe('kontextAus', () => {
  it('hängt nur den Pfad an, ohne Query und Hash', () => {
    const k = kontextAus({ pfad: '/material?c=abc#x', version: '1', userAgent: 'UA' });
    expect(k).toContain('`/material`');
    expect(k).not.toContain('c=abc');
    expect(k).not.toContain('#x');
    expect(k).toContain('UA');
  });

  it('nimmt den Fehler auf', () => {
    expect(kontextAus({ pfad: '/', fehler: '404 Not Found' })).toContain('404 Not Found');
  });
});

describe('issueLink', () => {
  it('zeigt auf gitworkshop.dev', () => {
    expect(issueLink({ id: '0'.repeat(64), pubkey: '1'.repeat(64) })).toMatch(
      /^https:\/\/gitworkshop\.dev\/nevent1/
    );
  });
});
