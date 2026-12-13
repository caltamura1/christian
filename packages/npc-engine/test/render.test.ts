import { describe, expect, it } from 'vitest';
import { fileName, renderGroup, renderNpc, safeName } from '../src';
import { encounter, keyNpc } from './fixtures';

describe('renderNpc', () => {
  const md = renderNpc(keyNpc());

  it('writes the skill frontmatter', () => {
    expect(md.startsWith('---\ntype: npc\nkey: true\nrace: Human\nclass: Fighter\ngender: Male\ncr: "3"\n')).toBe(true);
    expect(md).toContain('tags: [npc, key-npc]');
  });

  it('derives the stat block', () => {
    expect(md).toContain('**AC** 15 (brigandine) · **HP** 58 (9d8 + 18) · **Speed** 30 ft.');
    expect(md).toContain('| 16 (+3) | 12 (+1) | 14 (+2) | 10 (+0) | 12 (+1) | 13 (+1) |');
    expect(md).toContain('**Saving Throws** Str +5, Con +4');
    expect(md).toContain('**Skills** Athletics +5, Intimidation +3');
    expect(md).toContain('**Senses** passive Perception 11 · **Languages** Common, Dock Cant');
    expect(md).toContain('**CR** 3 (700 XP) · **Proficiency** +2');
    expect(md).toContain('***Shock Maul.*** *Melee Weapon Attack:* +5 to hit, reach 5 ft., one target. *Hit:* 10 (2d6 + 3) bludgeoning damage.');
  });

  it('lists spells under their tech source only', () => {
    expect(md).toContain('### Spellcasting\nCharisma, spell save DC 11, +3 to hit with spell attacks.\n- **Static Heart (augment):** 1/day: thunderwave');
    expect(md).toContain('### Static Heart (heart)\n*A rune-circuit coil stitched beside his heart.*\n**Effect:** Embedded spells: see Spellcasting\n**Tell:**');
  });

  it('section order follows the template', () => {
    const order = ['# Hesk Varrow', '> **At the table:**', '## Traits', '## History', '## Stat Block', '### Actions', '### Spellcasting', '## Augments'];
    const idx = order.map((h) => md.indexOf(h));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    expect(md).not.toContain('## Tech Items');
  });

  it('standard NPCs never render augments', () => {
    const npc = { ...keyNpc(), key: false };
    const out = renderNpc(npc);
    expect(out).not.toContain('## Augments');
    expect(out).toContain('tags: [npc]');
    expect(out).toContain('· Standard NPC*');
  });
});

describe('renderGroup', () => {
  const md = renderGroup(encounter());
  it('builds the XP table, stat blocks and roster', () => {
    expect(md).toContain('| Toll Thug | 2 | 1/2 | 100 | 200 |');
    expect(md).toContain('| Repeater Bandit | 3 | 1/8 | 25 | 75 |');
    expect(md).toContain('## Stat Block: Toll Thug\n**AC** 11 (leather) · **HP** 32 (5d8 + 10)');
    expect(md).toContain('*Ranged Weapon Attack:* +3 to hit, range 30/120 ft., one target. *Hit:* 4 (1d6 + 1) piercing damage.');
    expect(md).toContain('| Bram Kettle | Dwarf / M |');
    expect(md).not.toContain('Augments');
  });
});

describe('file names', () => {
  it('keeps letters, digits, spaces, hyphens and underscores', () => {
    expect(safeName('Mother Ilse Cog!')).toBe('Mother Ilse Cog');
    expect(safeName("Hesk 'Brass' Várrow")).toBe('Hesk Brass Varrow');
  });
  it('never overwrites: adds a number', () => {
    expect(fileName('Hesk Varrow', 'npc')).toBe('Hesk Varrow.md');
    expect(fileName('Hesk Varrow', 'npc', ['hesk varrow.md', 'Hesk Varrow 2.md'])).toBe('Hesk Varrow 3.md');
    expect(fileName('Wharf Toll Gang', 'group')).toBe('Encounter - Wharf Toll Gang.md');
  });
});
