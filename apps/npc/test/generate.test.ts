import { describe, expect, it } from 'vitest';
import { generate } from '../src/generate';
import { ARCHETYPES, BASIC_CRS, RACES } from '../src/tables';

const summarize = (issues: { level: string; path: string; message: string }[]) =>
  issues.map((i) => `${i.level} ${i.path}: ${i.message}`);

describe('Basic generator', () => {
  it('is reproducible from a seed', () => {
    const a = generate({ mode: 'key', seed: 42 });
    const b = generate({ mode: 'key', seed: 42 });
    expect(a.markdown).toBe(b.markdown);
    expect(generate({ mode: 'key', seed: 43 }).markdown).not.toBe(a.markdown);
  });

  for (const mode of ['standard', 'key'] as const) {
    it(`${mode}: every role x CR x race is valid with no warnings`, () => {
      const problems: string[] = [];
      let seed = 1;
      for (const arch of ARCHETYPES) for (const cr of BASIC_CRS) for (const race of RACES.map((r) => r.name)) {
        const r = generate({ mode, role: arch.id, cr, race, seed: seed++ });
        if (r.issues.length) problems.push(`${arch.id} CR ${cr} ${race}: ${summarize(r.issues).join('; ')}`);
      }
      expect(problems.slice(0, 15)).toEqual([]);
    });
  }

  it('random NPCs and groups are always valid', () => {
    const problems: string[] = [];
    for (let seed = 1; seed <= 1500; seed++) {
      const mode = (['standard', 'key', 'group'] as const)[seed % 3];
      const r = generate({ mode, seed });
      if (r.issues.length) problems.push(`${mode} #${seed}: ${summarize(r.issues).join('; ')}`);
    }
    expect(problems.slice(0, 15)).toEqual([]);
  });

  it('honours requested augment and item counts', () => {
    for (const n of [1, 2, 3, 4]) {
      const r = generate({ mode: 'key', augmentCount: n, seed: n });
      expect((r.spec as any).augments.length).toBe(n);
    }
    const s = generate({ mode: 'standard', role: 'thug', itemCount: 2, seed: 9 });
    expect((s.spec as any).stats.items.length).toBe(2);
    expect(s.markdown).toContain('### Spellcasting');
  });

  it('standard NPCs never get augments; casters get a spell item', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = generate({ mode: 'standard', role: 'acolyte', seed });
      expect(r.markdown).not.toContain('## Augments');
      expect(r.markdown).toMatch(/- \*\*.+ \(item\):\*\* at will: /);
    }
  });

  it('groups: counts add up and file name follows the skill', () => {
    const r = generate({ mode: 'group', groupSize: 6, groupTypes: 2, seed: 5 });
    const g = r.spec as any;
    expect(g.creatures.reduce((n: number, c: any) => n + c.count, 0)).toBe(6);
    expect(g.roster.length).toBe(6);
    expect(r.filename).toMatch(/^Encounter - .+\.md$/);
  });
});

describe('role picks', () => {
  it('random key NPCs are never commoners', () => {
    for (let seed = 1; seed <= 400; seed++) {
      expect((generate({ mode: 'key', seed }).spec as any).class).not.toBe('Commoner');
    }
  });
  it('multiattack uses the best weapon', () => {
    const r = generate({ mode: 'key', role: 'bandit', cr: '3', seed: 3 });
    expect(r.markdown).toMatch(/makes two (Repeater Crossbow|Chain-Shortblade) attacks/);
  });
});
