// 5e math and the setting defaults from the dnd-npc-generator skill.
import type { Abilities, Ability, CR, Size } from './types';

export const ABILITIES: Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const ABILITY_NAMES: Record<Ability, string> = {
  str: 'Strength', dex: 'Dexterity', con: 'Constitution',
  int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma',
};

export const SKILLS: Record<string, Ability> = {
  Acrobatics: 'dex', 'Animal Handling': 'wis', Arcana: 'int', Athletics: 'str',
  Deception: 'cha', History: 'int', Insight: 'wis', Intimidation: 'cha',
  Investigation: 'int', Medicine: 'wis', Nature: 'int', Perception: 'wis',
  Performance: 'cha', Persuasion: 'cha', Religion: 'int', 'Sleight of Hand': 'dex',
  Stealth: 'dex', Survival: 'wis',
};

const CR_VALUES: CR[] = ['0', '1/8', '1/4', '1/2', ...Array.from({ length: 30 }, (_, i) => String(i + 1))];

export function isCR(cr: string): boolean {
  return CR_VALUES.includes(cr);
}

/** "1/4" -> 0.25, "3" -> 3. Throws on anything that isn't a real CR. */
export function crValue(cr: CR): number {
  if (!isCR(cr)) throw new Error(`Invalid CR "${cr}"`);
  if (cr.includes('/')) {
    const [n, d] = cr.split('/').map(Number);
    return n / d;
  }
  return Number(cr);
}

/** modifier = floor((score - 10) / 2) */
export function abilityMod(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function signed(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

/** Proficiency by CR: 0-4 +2, 5-8 +3, 9-12 +4, 13-16 +5, 17-20 +6, 21-24 +7, 25-28 +8, 29-30 +9. */
export function proficiencyByCR(cr: CR): number {
  const v = crValue(cr);
  if (v <= 4) return 2;
  return 2 + Math.ceil((v - 4) / 4);
}

const XP: Record<CR, number> = {
  '0': 10, '1/8': 25, '1/4': 50, '1/2': 100, '1': 200, '2': 450, '3': 700, '4': 1100,
  '5': 1800, '6': 2300, '7': 2900, '8': 3900, '9': 5000, '10': 5900, '11': 7200,
  '12': 8400, '13': 10000, '14': 11500, '15': 13000, '16': 15000, '17': 18000,
  '18': 20000, '19': 22000, '20': 25000, '21': 33000, '22': 41000, '23': 50000,
  '24': 62000, '25': 75000, '26': 90000, '27': 105000, '28': 120000, '29': 135000, '30': 155000,
};

export function xpByCR(cr: CR): number {
  if (!isCR(cr)) throw new Error(`Invalid CR "${cr}"`);
  return XP[cr];
}

export function formatXP(xp: number): string {
  return xp.toLocaleString('en-US');
}

const HIT_DIE: Record<Size, number> = { Tiny: 4, Small: 6, Medium: 8, Large: 10, Huge: 12, Gargantuan: 20 };

export function hitDieForSize(size: Size = 'Medium'): number {
  return HIT_DIE[size];
}

/** Average of NdX rounded down, e.g. 2d6 -> 7, 9d8 -> 40. */
export function averageRoll(count: number, die: number): number {
  return Math.floor((count * (die + 1)) / 2);
}

function withModifier(base: string, mod: number): string {
  if (mod === 0) return base;
  return `${base} ${mod > 0 ? '+' : '-'} ${Math.abs(mod)}`;
}

/** HP = average of the hit dice + CON modifier x hit dice, shown as "58 (9d8 + 18)". Minimum 1. */
export function hitPoints(hitDice: number, conScore: number, size: Size = 'Medium'): { hp: number; text: string } {
  const die = hitDieForSize(size);
  const conTotal = abilityMod(conScore) * hitDice;
  const hp = Math.max(1, averageRoll(hitDice, die) + conTotal);
  return { hp, text: `${hp} (${withModifier(`${hitDice}d${die}`, conTotal)})` };
}

/** Parses "2d6", "1d10", "3d4". */
export function parseDice(dice: string): { count: number; die: number } {
  const m = /^\s*(\d+)d(\d+)\s*$/.exec(dice);
  if (!m) throw new Error(`Invalid dice "${dice}"`);
  return { count: Number(m[1]), die: Number(m[2]) };
}

/** "9 (2d6 + 2)" */
export function damageText(dice: string, mod: number): { avg: number; text: string } {
  const { count, die } = parseDice(dice);
  const avg = Math.max(1, averageRoll(count, die) + mod);
  return { avg, text: `${avg} (${withModifier(dice, mod)})` };
}

export function attackBonus(cr: CR, score: number): number {
  return proficiencyByCR(cr) + abilityMod(score);
}

export function spellSaveDC(cr: CR, score: number): number {
  return 8 + proficiencyByCR(cr) + abilityMod(score);
}

export function skillBonus(cr: CR, abilities: Abilities, skill: string, expertise = false): number {
  const ability = SKILLS[skill];
  if (!ability) throw new Error(`Unknown skill "${skill}"`);
  return abilityMod(abilities[ability]) + proficiencyByCR(cr) * (expertise ? 2 : 1);
}

/** Monster Manual NPC benchmarks listed in the skill. */
export interface Benchmark { name: string; cr: CR; ac: number; hp: number }

export const BENCHMARKS: Benchmark[] = [
  { name: 'Commoner', cr: '0', ac: 10, hp: 4 },
  { name: 'Guard', cr: '1/8', ac: 16, hp: 11 },
  { name: 'Bandit', cr: '1/8', ac: 12, hp: 11 },
  { name: 'Acolyte', cr: '1/4', ac: 10, hp: 9 },
  { name: 'Scout', cr: '1/2', ac: 13, hp: 16 },
  { name: 'Thug', cr: '1/2', ac: 11, hp: 32 },
  { name: 'Priest', cr: '2', ac: 13, hp: 27 },
  { name: 'Bandit Captain', cr: '2', ac: 15, hp: 65 },
  { name: 'Knight', cr: '3', ac: 18, hp: 52 },
  { name: 'Veteran', cr: '3', ac: 17, hp: 58 },
  { name: 'Gladiator', cr: '5', ac: 16, hp: 112 },
  { name: 'Mage', cr: '6', ac: 12, hp: 40 },
  { name: 'Assassin', cr: '8', ac: 15, hp: 78 },
];

/**
 * Benchmarks to compare against: the listed CR(s) closest to this one plus the nearest listed CR
 * on each side, so the right role can match (a CR 3 priest-type vs a CR 3 knight-type).
 */
export function benchmarksNear(cr: CR): Benchmark[] {
  const v = crValue(cr);
  const crs = [...new Set(BENCHMARKS.map((b) => crValue(b.cr)))].sort((a, b) => a - b);
  const below = crs.filter((c) => c < v).pop();
  const above = crs.find((c) => c > v);
  const exact = crs.includes(v) ? [v] : [];
  const keep = new Set([below, ...exact, above].filter((c): c is number => c !== undefined));
  return BENCHMARKS.filter((b) => keep.has(crValue(b.cr)));
}

/** Skill defaults: key NPC CR 3; standard and group members CR 1/8-1/2 (generator picks by role). */
export function defaultCR(mode: 'key' | 'standard' | 'group'): CR {
  return mode === 'key' ? '3' : '1/4';
}

/** Default augments for key NPCs: CR 0-2 -> 1, CR 3-6 -> 2, CR 7+ -> 3. */
export function defaultAugmentCount(cr: CR): number {
  const v = crValue(cr);
  if (v <= 2) return 1;
  if (v <= 6) return 2;
  return 3;
}

/** Allowed frequencies: "at will", "N/day", "N/day each", "Recharge 5-6", "Recharge 6". */
export const FREQUENCY_RE = /^(at will|\d+\/day( each)?|Recharge [1-6](-6)?)$/;
