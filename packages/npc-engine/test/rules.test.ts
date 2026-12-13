import { describe, expect, it } from 'vitest';
import {
  abilityMod, attackBonus, benchmarksNear, crValue, damageText, defaultAugmentCount, defaultCR,
  hitPoints, proficiencyByCR, skillBonus, spellSaveDC, xpByCR,
} from '../src';

describe('ability modifiers', () => {
  it('floor((score - 10) / 2)', () => {
    expect([1, 8, 9, 10, 11, 14, 15, 20, 30].map(abilityMod)).toEqual([-5, -1, -1, 0, 0, 2, 2, 5, 10]);
  });
});

describe('CR tables', () => {
  it('parses fractional CRs and rejects junk', () => {
    expect(crValue('1/8')).toBe(0.125);
    expect(crValue('12')).toBe(12);
    expect(() => crValue('1/3')).toThrow();
    expect(() => crValue('31')).toThrow();
  });
  it('proficiency by CR: 0-4 +2, 5-8 +3, 9-12 +4, 13-16 +5', () => {
    expect(['0', '1/2', '4', '5', '8', '9', '12', '13', '16', '17', '30'].map(proficiencyByCR))
      .toEqual([2, 2, 2, 3, 3, 4, 4, 5, 5, 6, 9]);
  });
  it('XP by CR matches the skill', () => {
    expect(['0', '1/8', '1/4', '1/2', '1', '2', '3', '4', '5', '6', '7', '8'].map(xpByCR))
      .toEqual([10, 25, 50, 100, 200, 450, 700, 1100, 1800, 2300, 2900, 3900]);
  });
});

describe('derived numbers', () => {
  it('HP shown as "58 (9d8 + 18)"', () => {
    expect(hitPoints(9, 14).text).toBe('58 (9d8 + 18)');
    expect(hitPoints(2, 10).text).toBe('9 (2d8)');
    expect(hitPoints(3, 8).text).toBe('10 (3d8 - 3)');
    expect(hitPoints(4, 10, 'Small').text).toBe('14 (4d6)');
    expect(hitPoints(1, 1).hp).toBe(1);
  });
  it('damage shown as "9 (2d6 + 2)"', () => {
    expect(damageText('2d6', 2).text).toBe('9 (2d6 + 2)');
    expect(damageText('1d4', -1).text).toBe('1 (1d4 - 1)');
  });
  it('attack bonus = proficiency + modifier; DC = 8 + proficiency + modifier', () => {
    expect(attackBonus('3', 16)).toBe(5);
    expect(attackBonus('5', 16)).toBe(6);
    expect(spellSaveDC('3', 13)).toBe(11);
    expect(spellSaveDC('6', 17)).toBe(14);
  });
  it('skill bonus with proficiency and expertise', () => {
    const abilities = { str: 10, dex: 16, con: 10, int: 10, wis: 12, cha: 10 };
    expect(skillBonus('1', abilities, 'Stealth')).toBe(5);
    expect(skillBonus('1', abilities, 'Stealth', true)).toBe(7);
    expect(skillBonus('1', abilities, 'Perception')).toBe(3);
  });
});

describe('skill defaults', () => {
  it('key NPC CR 3, others low CR', () => {
    expect(defaultCR('key')).toBe('3');
    expect(crValue(defaultCR('standard'))).toBeLessThanOrEqual(0.5);
  });
  it('augments: CR 0-2 -> 1, 3-6 -> 2, 7+ -> 3', () => {
    expect(['0', '2', '3', '6', '7', '12'].map(defaultAugmentCount)).toEqual([1, 1, 2, 2, 3, 3]);
  });
  it('benchmarks: the CR itself plus the nearest listed CR on each side', () => {
    expect(benchmarksNear('3').map((b) => b.name)).toEqual(['Priest', 'Bandit Captain', 'Knight', 'Veteran', 'Gladiator']);
    expect(benchmarksNear('4').map((b) => b.name)).toEqual(['Knight', 'Veteran', 'Gladiator']);
    expect(benchmarksNear('0').map((b) => b.name)).toEqual(['Commoner', 'Guard', 'Bandit']);
    expect(benchmarksNear('8').map((b) => b.name)).toEqual(['Mage', 'Assassin']);
  });
});
