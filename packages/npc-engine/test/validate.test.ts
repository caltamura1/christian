import { describe, expect, it } from 'vitest';
import { hasErrors, validateGroup, validateNpc } from '../src';
import { encounter, keyNpc } from './fixtures';

const messages = (issues: { level: string; message: string }[], level = 'error') =>
  issues.filter((i) => i.level === level).map((i) => i.message).join(' | ');

describe('validateNpc', () => {
  it('accepts a correct key NPC', () => {
    const issues = validateNpc(keyNpc(), { mode: 'key' });
    expect(issues).toEqual([]);
  });

  it('rejects augments on a standard NPC and saves on a standard NPC', () => {
    const npc = { ...keyNpc(), key: false };
    expect(messages(validateNpc(npc))).toMatch(/only key NPCs have augments/);
    expect(messages(validateNpc(npc))).toMatch(/saving throw proficiencies are for key NPCs only/);
  });

  it('enforces a requested augment count, but only warns on the default', () => {
    const npc = keyNpc();
    npc.augments = npc.augments!.slice(0, 1);
    expect(hasErrors(validateNpc(npc, { mode: 'key', augmentCount: 2 }))).toBe(true);
    const issues = validateNpc(npc, { mode: 'key' });
    expect(hasErrors(issues)).toBe(false);
    expect(messages(issues, 'warning')).toMatch(/expected 2/);
  });

  it('a source does exactly one thing', () => {
    const both = keyNpc();
    both.augments![0].spells = [{ frequency: '1/day', spells: ['shield'] }];
    expect(messages(validateNpc(both))).toMatch(/does two things/);
    const none = keyNpc();
    delete none.augments![0].effect;
    expect(messages(validateNpc(none))).toMatch(/does nothing/);
  });

  it('every source needs a tell and a slot', () => {
    const npc = keyNpc();
    npc.augments![0].tell = '';
    npc.augments![1].slot = ' ';
    const m = messages(validateNpc(npc));
    expect(m).toMatch(/tell is required/);
    expect(m).toMatch(/slot is required/);
  });

  it('no spellcasting outside a tech source', () => {
    const npc = keyNpc();
    npc.stats.passives = [{ name: 'Innate Spellcasting', text: 'Casts darkness 1/day.' }];
    expect(messages(validateNpc(npc))).toMatch(/outside a tech source/);
  });

  it('spells need a casting ability and a 5e frequency', () => {
    const npc = keyNpc();
    delete npc.stats.spellcastingAbility;
    npc.augments![1].spells![0].frequency = 'twice a day';
    const m = messages(validateNpc(npc));
    expect(m).toMatch(/casting ability is required/);
    expect(m).toMatch(/not a 5e NPC frequency/);
  });

  it('warns when stats drift far from the benchmark', () => {
    const npc = keyNpc();
    npc.stats.armor.ac = 22;
    npc.stats.hitDice = 30;
    const w = messages(validateNpc(npc), 'warning');
    expect(w).toMatch(/AC 22 is far from the benchmark/);
    expect(w).toMatch(/HP \d+ is far from the benchmark/);
  });

  it('honours requested mode, CR and item count', () => {
    const m = messages(validateNpc(keyNpc(), { mode: 'standard', cr: '5', itemCount: 1 }));
    expect(m).toMatch(/requested a standard NPC/);
    expect(m).toMatch(/requested CR 5/);
    expect(m).toMatch(/expected 1/);
  });
});

describe('validateGroup', () => {
  it('accepts a correct encounter', () => {
    expect(validateGroup(encounter())).toEqual([]);
  });
  it('warns when the roster does not match the head count', () => {
    const g = encounter();
    g.roster.pop();
    expect(messages(validateGroup(g), 'warning')).toMatch(/4 names for 5 creatures/);
  });
});
