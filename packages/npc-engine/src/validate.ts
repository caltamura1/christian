// Enforces the dnd-npc-generator skill's setting rules on a spec.
// Errors = the spec breaks a rule and must be fixed. Warnings = worth a look (e.g. off-benchmark stats).
import {
  ABILITIES, FREQUENCY_RE, SKILLS, benchmarksNear, defaultAugmentCount, hitPoints, isCR, parseDice,
} from './rules';
import type { GenerateRequest, GroupSpec, Issue, NpcSpec, StatBlockSpec, TechSource } from './types';

const err = (path: string, message: string): Issue => ({ level: 'error', path, message });
const warn = (path: string, message: string): Issue => ({ level: 'warning', path, message });
const blank = (s: string | undefined) => !s || !s.trim();

function validateSource(src: TechSource, path: string): Issue[] {
  const out: Issue[] = [];
  for (const f of ['name', 'slot', 'flavor', 'tell'] as const) {
    if (blank(src[f])) out.push(err(`${path}.${f}`, `${f} is required`));
  }
  const hasEffect = !blank(src.effect);
  const hasSpells = !!src.spells && src.spells.length > 0;
  if (hasEffect && hasSpells) out.push(err(path, `"${src.name}" does two things: a source has either one ability or one set of spells`));
  if (!hasEffect && !hasSpells) out.push(err(path, `"${src.name}" does nothing: give it one ability or one set of spells`));
  src.spells?.forEach((g, i) => {
    if (!FREQUENCY_RE.test(g.frequency)) out.push(err(`${path}.spells[${i}].frequency`, `"${g.frequency}" is not a 5e NPC frequency (at will, N/day, N/day each)`));
    if (g.spells.length === 0 || g.spells.some(blank)) out.push(err(`${path}.spells[${i}]`, 'spell list is empty'));
  });
  return out;
}

function validateStats(s: StatBlockSpec, path: string, opts: { key: boolean; techSources: TechSource[] }): Issue[] {
  const out: Issue[] = [];
  if (!isCR(s.cr)) {
    out.push(err(`${path}.cr`, `"${s.cr}" is not a valid CR`));
    return out;
  }
  for (const a of ABILITIES) {
    const v = s.abilities[a];
    if (!Number.isInteger(v) || v < 1 || v > 30) out.push(err(`${path}.abilities.${a}`, 'ability scores are whole numbers from 1 to 30'));
  }
  if (!Number.isInteger(s.hitDice) || s.hitDice < 1) out.push(err(`${path}.hitDice`, 'hit dice must be a whole number of at least 1'));
  if (!Number.isInteger(s.armor.ac) || s.armor.ac < 5 || s.armor.ac > 25) out.push(err(`${path}.armor.ac`, 'AC must be 5 to 25'));
  if (s.saves?.length && !opts.key) out.push(err(`${path}.saves`, 'saving throw proficiencies are for key NPCs only'));
  s.skills?.forEach((sk, i) => {
    if (!SKILLS[sk.skill]) out.push(err(`${path}.skills[${i}]`, `unknown skill "${sk.skill}"`));
  });
  s.actions.forEach((a, i) => {
    if (a.kind === 'weapon') {
      try { parseDice(a.damageDice); } catch { out.push(err(`${path}.actions[${i}].damageDice`, `"${a.damageDice}" is not dice like 2d6`)); }
    }
  });
  if (s.actions.length === 0) out.push(err(`${path}.actions`, 'needs at least one action'));

  // All magic is tech-sourced: no innate/racial/class spellcasting written as a trait or action.
  const named = [...(s.passives ?? []), ...s.actions.filter((a) => a.kind === 'text'), ...(s.bonusActions ?? []), ...(s.reactions ?? [])];
  for (const n of named) {
    if (/spellcasting|innate|legacy/i.test(n.name)) out.push(err(path, `"${n.name}" looks like spellcasting outside a tech source; put spells on an augment or item`));
  }
  if (opts.techSources.some((t) => t.spells?.length) && !s.spellcastingAbility) {
    out.push(err(`${path}.spellcastingAbility`, 'a tech source has spells, so a casting ability is required'));
  }

  // Keep AC and HP near the Monster Manual benchmark for the CR.
  if (Number.isInteger(s.hitDice) && s.hitDice >= 1 && Number.isInteger(s.abilities.con)) {
    const marks = benchmarksNear(s.cr);
    const acMin = Math.min(...marks.map((b) => b.ac)) - 2;
    const acMax = Math.max(...marks.map((b) => b.ac)) + 2;
    const hpMin = Math.floor(Math.min(...marks.map((b) => b.hp)) * 0.5);
    const hpMax = Math.ceil(Math.max(...marks.map((b) => b.hp)) * 1.5);
    const { hp } = hitPoints(s.hitDice, s.abilities.con, s.size);
    const names = marks.map((b) => `${b.name} CR ${b.cr}`).join(', ');
    if (s.armor.ac < acMin || s.armor.ac > acMax) out.push(warn(`${path}.armor.ac`, `AC ${s.armor.ac} is far from the benchmark (${names})`));
    if (hp < hpMin || hp > hpMax) out.push(warn(`${path}.hitDice`, `HP ${hp} is far from the benchmark (${names})`));
  }
  s.items?.forEach((it, i) => out.push(...validateSource(it, `${path}.items[${i}]`)));
  return out;
}

export function validateNpc(npc: NpcSpec, request?: GenerateRequest): Issue[] {
  const out: Issue[] = [];
  for (const f of ['name', 'race', 'class', 'gender'] as const) {
    if (blank(npc[f])) out.push(err(f, `${f} is required`));
  }
  const t = npc.traits;
  for (const f of ['appearance', 'distinctTrait', 'personality', 'speakingStyle', 'sampleLine', 'motivation', 'flaw', 'history'] as const) {
    if (blank(t[f])) out.push(err(`traits.${f}`, `${f} is required`));
  }
  for (const f of ['looks', 'soundsLike', 'wants'] as const) {
    if (blank(t.atTable[f])) out.push(err(`traits.atTable.${f}`, `${f} is required`));
  }
  const sentences = t.history.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length;
  if (sentences < 2 || sentences > 4) out.push(warn('traits.history', `history should be 2-4 sentences (has ${sentences})`));

  const augments = npc.augments ?? [];
  const items = npc.stats.items ?? [];
  if (!npc.key && augments.length) out.push(err('augments', 'only key NPCs have augments'));
  if (npc.key && isCR(npc.stats.cr)) {
    const wanted = request?.augmentCount ?? defaultAugmentCount(npc.stats.cr);
    if (augments.length !== wanted) {
      const msg = `has ${augments.length} augment(s), expected ${wanted}`;
      out.push(request?.augmentCount !== undefined ? err('augments', msg) : warn('augments', `${msg} (default for CR ${npc.stats.cr})`));
    }
  }
  if (request?.itemCount !== undefined && items.length !== request.itemCount) {
    out.push(err('stats.items', `has ${items.length} item(s), expected ${request.itemCount}`));
  }
  if (request && (request.mode === 'key') !== npc.key) out.push(err('key', `requested a ${request.mode} NPC`));
  if (request?.cr && request.cr !== npc.stats.cr) out.push(err('stats.cr', `requested CR ${request.cr}, got ${npc.stats.cr}`));

  augments.forEach((a, i) => out.push(...validateSource(a, `augments[${i}]`)));
  out.push(...validateStats(npc.stats, 'stats', { key: npc.key, techSources: [...augments, ...items] }));
  return out;
}

export function validateGroup(group: GroupSpec): Issue[] {
  const out: Issue[] = [];
  if (blank(group.name)) out.push(err('name', 'name is required'));
  if (group.creatures.length === 0) out.push(err('creatures', 'needs at least one creature type'));
  group.creatures.forEach((c, i) => {
    if (blank(c.type)) out.push(err(`creatures[${i}].type`, 'type is required'));
    if (!Number.isInteger(c.count) || c.count < 1) out.push(err(`creatures[${i}].count`, 'count must be at least 1'));
    out.push(...validateStats(c.stats, `creatures[${i}].stats`, { key: false, techSources: c.stats.items ?? [] }));
  });
  if (group.tactics.length < 2 || group.tactics.length > 3) out.push(warn('tactics', 'tactics should be 2-3 bullets'));
  const total = group.creatures.reduce((n, c) => n + (Number.isInteger(c.count) ? c.count : 0), 0);
  if (group.roster.length !== total) out.push(warn('roster', `roster has ${group.roster.length} names for ${total} creatures`));
  return out;
}

export const hasErrors = (issues: Issue[]) => issues.some((i) => i.level === 'error');
