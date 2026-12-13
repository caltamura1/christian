// Basic generator: random tables -> spec -> engine validates -> Markdown.
import {
  abilityMod, crValue, damageText, defaultAugmentCount, fileName, hasErrors, hitDieForSize, proficiencyByCR,
  renderGroup, renderNpc, validateGroup, validateNpc,
} from '@twt/npc-engine';
import type {
  Abilities, Ability, Action, GenerateRequest, GroupSpec, Issue, NamedText, NpcSpec, StatBlockSpec, TechSource,
} from '@twt/npc-engine';
import { chance, makeRng, newSeed, pick, pickN, type Rng } from './random';
import {
  ADJECTIVES, ARCHETYPES, ARMOR, BEHAVIORS, BUILDS, CASTING_ABILITY, CLOTHES, DELIVERY, DISTINCT_TRAITS, EFFECT_AUGMENTS,
  EVENTS, FACTIONS, FIRST_NAMES, FLAWS, GANG_NOUN, GANG_PREFIX, GENDERS, GENDER_SHORT, HONORIFICS, HOOKS, LOCATIONS,
  MOTIVATIONS, ORIGINS, QUIRKS, RACES, SAMPLE_LINES, SENSES, SPELL_AUGMENTS, SPELL_ITEMS, SPELLS, SURNAMES, TACTICS,
  TARGETS, WEAPONS, type ArmorKind, type Archetype, type Casting, type Race,
} from './tables';

export interface GenerateOptions {
  mode: 'key' | 'standard' | 'group';
  /** Archetype id; blank = random. */
  role?: string;
  cr?: string;
  race?: string;
  gender?: string;
  name?: string;
  faction?: string;
  location?: string;
  augmentCount?: number;
  itemCount?: number;
  groupSize?: number;
  groupTypes?: number;
  seed?: number;
}

export interface GenerateResult {
  kind: 'npc' | 'group';
  spec: NpcSpec | GroupSpec;
  markdown: string;
  filename: string;
  issues: Issue[];
  seed: number;
  title: string;
}

const LANG: Record<string, string> = {
  Dwarf: 'Dwarvish', Elf: 'Elvish', 'Half-Elf': 'Elvish', Halfling: 'Halfling', Gnome: 'Gnomish',
  'Half-Orc': 'Orc', Tiefling: 'Infernal', Dragonborn: 'Draconic',
};
const BREATH = [['fire', 'fire'], ['arcing sparks', 'lightning'], ['acrid foundry smoke', 'acid'], ['freezing vapor', 'cold']];
const ARMOR_ORDER: ArmorKind[] = ['none', 'light', 'medium', 'heavy'];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fill = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));

function archetypeFor(rng: Rng, role: string | undefined, maxCR?: number, noCommoner = false): Archetype {
  const found = role && ARCHETYPES.find((a) => a.id === role);
  if (found) return found;
  const pool = ARCHETYPES.filter((a) => (maxCR === undefined || crValue(a.cr) <= maxCR) && !((noCommoner || maxCR !== undefined) && a.id === 'commoner'));
  return pick(rng, pool);
}

function raceFor(rng: Rng, name?: string): Race {
  return (name && RACES.find((r) => r.name === name)) || pick(rng, RACES);
}

function maxSpellLevel(cr: string): number {
  const v = crValue(cr);
  if (v <= 0.5) return 1;
  if (v <= 3) return 2;
  return 3;
}

function abilitiesFor(rng: Rng, arch: Archetype, cr: string): Abilities {
  const scores = [...TARGETS[cr].scores];
  const out = {} as Abilities;
  arch.priority.forEach((a, i) => { out[a] = scores[i]; });
  // A little variety outside the main ability.
  for (const a of pickN(rng, arch.priority.slice(1), 2)) out[a] = Math.min(20, Math.max(3, out[a] + (chance(rng, 0.5) ? 1 : -1)));
  return out;
}

function armorFor(rng: Rng, arch: Archetype, dex: number, targetAC: number): StatBlockSpec['armor'] {
  const dexMod = abilityMod(dex);
  const options = (maxKind: number) => {
    const out: { ac: number; name?: string; rank: number }[] = [];
    ARMOR_ORDER.slice(0, maxKind + 1).forEach((kind, rank) => {
      for (const a of ARMOR[kind]) {
        const base = a.base + (a.dexCap === null ? dexMod : Math.min(dexMod, a.dexCap));
        for (const shield of arch.shield ? [false, true] : [false]) {
          const name = [a.name, shield ? 'shield' : ''].filter(Boolean).join(', ');
          out.push({ ac: base + (shield ? 2 : 0), name: name || undefined, rank: rank * 2 + (shield ? 1 : 0) });
        }
      }
    });
    return out;
  };
  // Stay in the role's armor if it gets within 1 of the target; otherwise allow heavier armor.
  let maxKind = ARMOR_ORDER.indexOf(arch.armor);
  let opts = options(maxKind);
  const gap = (o: { ac: number }[]) => Math.min(...o.map((x) => Math.abs(x.ac - targetAC)));
  while (gap(opts) > 1 && maxKind < ARMOR_ORDER.length - 1) opts = options(++maxKind);
  const best = gap(opts);
  const closest = opts.filter((o) => Math.abs(o.ac - targetAC) === best);
  const topRank = Math.max(...closest.map((o) => o.rank));
  const chosen = pick(rng, closest.filter((o) => o.rank === topRank));
  return { ac: chosen.ac, name: chosen.name };
}

function attackAbility(w: (typeof WEAPONS)[string], abilities: Abilities): Ability {
  if (w.range === 'ranged') return 'dex';
  if (w.finesse) return abilities.dex > abilities.str ? 'dex' : 'str';
  return 'str';
}

function sneakDice(cr: string): number {
  const v = crValue(cr);
  if (v < 1) return 1;
  if (v <= 3) return 2;
  if (v <= 6) return 3;
  return 4;
}

function spellSource(rng: Rng, casting: Casting, cr: string, template: { name: string; slot: string; flavor: string; tell: string }): TechSource {
  const lists = SPELLS[casting];
  const top = maxSpellLevel(cr);
  const cantrip = pick(rng, lists[0]);
  const leveled = pickN(rng, lists.slice(1, top + 1).flat(), crValue(cr) >= 2 ? 2 : 1);
  const daily = leveled.length > 1 ? '1/day each' : crValue(cr) >= 4 ? '2/day' : '1/day';
  return {
    name: template.name,
    slot: template.slot,
    flavor: template.flavor,
    spells: [{ frequency: 'at will', spells: [cantrip] }, { frequency: daily, spells: leveled }],
    tell: template.tell,
  };
}

interface StatsInput {
  arch: Archetype;
  cr: string;
  race: Race;
  subject: string;
  key: boolean;
  augmentCount: number;
  itemCount?: number;
}

/** Builds a stat block plus its tech sources. `subject` is how actions refer to the creature. */
function buildStats(rng: Rng, input: StatsInput): { stats: StatBlockSpec; augments: TechSource[] } {
  const { arch, cr, race, subject, key } = input;
  const target = TARGETS[cr];
  const abilities = abilitiesFor(rng, arch, cr);
  const size = race.small ? 'Small' : 'Medium';
  const prof = proficiencyByCR(cr);
  const conMod = abilityMod(abilities.con);
  const perDie = (hitDieForSize(size) + 1) / 2 + conMod;
  const targetHP = target.hp * (key ? 0.9 : 1);
  const hitDice = Math.max(1, Math.round(targetHP / Math.max(1, perDie)));
  const armor = armorFor(rng, arch, abilities.dex, target.ac);
  const v = crValue(cr);
  const Subject = cap(subject);
  const physDC = 8 + prof + Math.max(abilityMod(abilities.str), conMod);

  const weapons = arch.weapons.map((id) => WEAPONS[id]);
  const actions: Action[] = weapons.map((w) => ({
    kind: 'weapon', name: w.name, range: w.range, ability: attackAbility(w, abilities),
    reach: w.reach, damageDice: w.dice, damageType: w.type,
  }));
  const passives: NamedText[] = [];
  const reactions: NamedText[] = [];
  let multiattack: string | undefined;
  if (v >= 2 && arch.style !== 'caster') {
    const best = [...weapons].sort((a, b) => {
      const score = (w: typeof a) => abilityMod(abilities[attackAbility(w, abilities)]) * 2 + parseInt(w.dice) * Number(w.dice.split('d')[1]);
      return score(b) - score(a);
    })[0];
    multiattack = `${Subject} makes ${v >= 5 ? 'three' : 'two'} ${best.name} attacks.`;
  }
  if (arch.passive === 'sneak') {
    const n = sneakDice(cr);
    passives.push({ name: 'Sneak Attack (1/Turn)', text: `${Subject} deals an extra ${damageText(`${n}d6`, 0).text} damage on a weapon hit when it has advantage on the attack roll, or when an ally that isn't incapacitated is within 5 ft. of the target.` });
  }
  if (arch.passive === 'pack') passives.push({ name: 'Pack Tactics', text: `${Subject} has advantage on an attack roll against a creature if at least one ally that isn't incapacitated is within 5 ft. of that creature.` });
  if (arch.passive === 'brave') passives.push({ name: 'Brave', text: `${Subject} has advantage on saving throws against being frightened.` });
  if (arch.passive === 'parry') reactions.push({ name: 'Parry', text: `${Subject} adds ${prof} to its AC against one melee attack that would hit it, as long as it can see the attacker and is wielding a melee weapon.` });
  if (race.breath) {
    const [what, type] = pick(rng, BREATH);
    const dmg = damageText(v >= 5 ? '4d6' : '2d6', 0).text;
    actions.push({ kind: 'text', name: 'Breath Weapon (Recharge 5-6)', text: `${Subject} exhales ${what} in a 15-ft. cone. Each creature there makes a DC ${8 + prof + conMod} Dexterity saving throw, taking ${dmg} ${type} damage on a failed save, or half as much on a success.` });
  }

  // Tech sources. Augments for key NPCs only; spell items for anyone whose concept calls for magic.
  const augments: TechSource[] = [];
  const items: TechSource[] = [];
  const casting: Casting | undefined = arch.casting;
  if (key) {
    const wantSpellAug = !!casting && input.augmentCount > 0;
    if (wantSpellAug) augments.push(spellSource(rng, casting!, cr, pick(rng, SPELL_AUGMENTS)));
    const usedSlots = new Set(augments.map((a) => a.slot));
    const effects = pickN(rng, EFFECT_AUGMENTS.filter((e) => !usedSlots.has(e.slot)), EFFECT_AUGMENTS.length);
    for (const e of effects) {
      if (augments.length >= input.augmentCount) break;
      if (usedSlots.has(e.slot)) continue;
      usedSlots.add(e.slot);
      const heal = damageText('2d8', conMod).text;
      augments.push({ name: e.name, slot: e.slot, flavor: e.flavor, tell: e.tell, effect: fill(e.effect, { first: Subject, dc: physDC, heal }) });
    }
  }
  const hasSpellAugment = augments.some((a) => a.spells?.length);
  const itemCount = input.itemCount ?? (casting && !hasSpellAugment ? 1 : 0);
  const itemCasting: Casting = casting ?? pick(rng, ['arcane', 'divine', 'charm'] as Casting[]);
  for (const t of pickN(rng, SPELL_ITEMS, itemCount)) items.push(spellSource(rng, itemCasting, cr, t));

  const anySpells = [...augments, ...items].some((s) => s.spells?.length);
  const spellcastingAbility = anySpells ? (casting ? CASTING_ABILITY[casting] : CASTING_ABILITY[itemCasting]) : undefined;

  const languages = ['Common'];
  if (LANG[race.name]) languages.push(LANG[race.name]);
  if (arch.class === 'Rogue') languages.push("Thieves' Cant");

  const stats: StatBlockSpec = {
    cr, size, hitDice, abilities, armor,
    speed: race.small ? '25 ft.' : '30 ft.',
    saves: key ? arch.priority.slice(0, 2) : undefined,
    skills: arch.skills.map((skill) => ({ skill, expertise: arch.passive === 'sneak' && skill === 'Stealth' && v >= 4 })),
    senses: race.darkvision ? ['darkvision 60 ft.'] : [],
    languages,
    passives,
    multiattack,
    actions,
    reactions,
    spellcastingAbility,
    items,
  };
  return { stats, augments };
}

function nameFor(rng: Rng, race: Race, gender: string, allowHonorific: boolean): string {
  const firsts = FIRST_NAMES[race.culture][gender as 'Male' | 'Female' | 'Nonbinary'] ?? FIRST_NAMES[race.culture].Nonbinary;
  const first = pick(rng, firsts);
  const last = pick(rng, SURNAMES[race.culture]);
  const name = `${first} ${last}`;
  if (!allowHonorific || !chance(rng, 0.2)) return name;
  const h = pick(rng, HONORIFICS.filter((x) => !(gender === 'Male' && /Mother|Sister/.test(x)) && !(gender === 'Female' && /Father|Brother/.test(x))));
  return `${h} ${name}`;
}

function firstNameOf(full: string): string {
  const parts = full.split(' ');
  return HONORIFICS.includes(parts[0]) ? `${parts[0]} ${parts[1]}` : parts[0];
}

function generateNpcOnce(rng: Rng, opts: GenerateOptions): { spec: NpcSpec; request: GenerateRequest } {
  const key = opts.mode === 'key';
  const arch = archetypeFor(rng, opts.role, undefined, key);
  const cr = opts.cr && TARGETS[opts.cr] ? opts.cr : key ? (crValue(arch.cr) < 3 ? '3' : arch.cr) : arch.cr;
  const race = raceFor(rng, opts.race);
  const gender = opts.gender && (GENDERS as readonly string[]).includes(opts.gender) ? opts.gender : pick(rng, GENDERS);
  const name = opts.name?.trim() || nameFor(rng, race, gender, true);
  const first = firstNameOf(name);
  const augmentCount = key ? opts.augmentCount ?? defaultAugmentCount(cr) : 0;
  const { stats, augments } = buildStats(rng, { arch, cr, race, subject: first, key, augmentCount, itemCount: opts.itemCount });

  const build = pick(rng, BUILDS);
  const clothes = pick(rng, CLOTHES);
  const adjectives = pickN(rng, ADJECTIVES, 3);
  const delivery = pick(rng, DELIVERY);
  const motivation = pick(rng, MOTIVATIONS);
  const spec: NpcSpec = {
    name, key, race: race.name, class: arch.class, gender,
    faction: opts.faction?.trim() || pick(rng, FACTIONS),
    location: opts.location?.trim() || pick(rng, LOCATIONS),
    traits: {
      appearance: `${build}, ${clothes}. ${pick(rng, SENSES)}`,
      distinctTrait: pick(rng, DISTINCT_TRAITS),
      personality: `${adjectives[0]}, ${adjectives[1].toLowerCase()}, ${adjectives[2].toLowerCase()}. ${pick(rng, BEHAVIORS)}`,
      speakingStyle: delivery,
      sampleLine: pick(rng, SAMPLE_LINES),
      motivation: motivation.long,
      flaw: pick(rng, FLAWS),
      history: [fill(pick(rng, ORIGINS.default), { first }), pick(rng, EVENTS), pick(rng, HOOKS)].join(' '),
      atTable: {
        looks: `${arch.noun.toLowerCase()} ${clothes}, ${build.toLowerCase()}`,
        soundsLike: delivery.replace(/\.$/, '').toLowerCase(),
        wants: motivation.short,
      },
    },
    stats,
    augments: key ? augments : undefined,
  };
  const request: GenerateRequest = {
    mode: key ? 'key' : 'standard',
    cr: opts.cr || undefined,
    augmentCount: key ? opts.augmentCount : undefined,
    itemCount: opts.itemCount,
  };
  return { spec, request };
}

function generateGroupOnce(rng: Rng, opts: GenerateOptions): GroupSpec {
  const size = Math.min(12, Math.max(2, opts.groupSize ?? 4));
  const typeCount = Math.min(2, Math.max(1, opts.groupTypes ?? (size >= 4 ? 2 : 1)));
  const main = archetypeFor(rng, opts.role, 0.5);
  const second = typeCount === 2
    ? archetypeFor(rng, undefined, 0.5)
    : undefined;
  const prefix = pick(rng, GANG_PREFIX);
  const crFor = (a: Archetype) => (opts.cr && TARGETS[opts.cr] ? opts.cr : crValue(a.cr) > 0.5 ? '1/2' : a.cr);
  const types = [main, ...(second && second.id !== main.id ? [second] : [])];
  const mainCount = types.length === 2 ? Math.ceil(size * 0.6) : size;
  const counts = types.length === 2 ? [mainCount, size - mainCount] : [size];

  const creatures = types.map((arch, i) => {
    const type = `${prefix} ${arch.noun}`;
    // One stat block per creature type: Medium human-shaped unless a race was chosen.
    const race = opts.race ? raceFor(rng, opts.race) : RACES[0];
    const { stats } = buildStats(rng, { arch, cr: crFor(arch), race, subject: `the ${type.toLowerCase()}`, key: false, augmentCount: 0 });
    return { type, count: counts[i], stats };
  });

  // Every roster member gets a different name, trait and quirk.
  const total = counts.reduce((a, b) => a + b, 0);
  const traits = pickN(rng, DISTINCT_TRAITS, total);
  const quirks = pickN(rng, QUIRKS, total);
  const names = new Set<string>();
  const roster = Array.from({ length: total }, (_, i) => {
    const race = opts.race ? raceFor(rng, opts.race) : pick(rng, RACES);
    const gender = opts.gender && (GENDERS as readonly string[]).includes(opts.gender) ? opts.gender : pick(rng, GENDERS);
    let name = nameFor(rng, race, gender, false);
    for (let n = 0; names.has(name) && n < 20; n++) name = nameFor(rng, race, gender, false);
    names.add(name);
    return {
      name,
      raceGender: `${race.name} / ${GENDER_SHORT[gender]}`,
      distinctTrait: (traits[i] ?? pick(rng, DISTINCT_TRAITS)).replace(/\.$/, ''),
      quirk: quirks[i] ?? pick(rng, QUIRKS),
    };
  });

  const t = TACTICS[main.style];
  const t2 = second ? TACTICS[second.style] : t;
  const noun = pick(rng, GANG_NOUN.filter((n) => !n.includes(prefix)));
  return {
    name: opts.name?.trim() || `${prefix} ${noun}`,
    tactics: [pick(rng, t.open), pick(rng, t2.protect), pick(rng, t.flee)],
    creatures: creatures.map(({ type, count, stats }) => ({ type, count, stats })),
    roster,
  };
}

const MAX_TRIES = 25;

export function generate(opts: GenerateOptions, existingFiles: Iterable<string> = []): GenerateResult {
  const seed = opts.seed ?? newSeed();
  const rng = makeRng(seed);
  let last: Issue[] = [];
  for (let i = 0; i < MAX_TRIES; i++) {
    if (opts.mode === 'group') {
      const spec = generateGroupOnce(rng, opts);
      const issues = validateGroup(spec);
      if (hasErrors(issues)) { last = issues; continue; }
      return { kind: 'group', spec, issues, seed, markdown: renderGroup(spec), filename: fileName(spec.name, 'group', existingFiles), title: spec.name };
    }
    const { spec, request } = generateNpcOnce(rng, opts);
    const issues = validateNpc(spec, request);
    if (hasErrors(issues)) { last = issues; continue; }
    return { kind: 'npc', spec, issues, seed, markdown: renderNpc(spec), filename: fileName(spec.name, 'npc', existingFiles), title: spec.name };
  }
  throw new Error(`Could not build a valid NPC with those options: ${last.filter((x) => x.level === 'error').map((x) => x.message).join('; ')}`);
}
