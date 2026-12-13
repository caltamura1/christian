// Data model for the D&D / Cyberpunk NPC Generator.
// A "spec" is what a generator (random tables or AI) produces: creative content plus raw choices.
// The engine derives every number from the spec and renders the Obsidian Markdown.

export type Ability = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
export type Abilities = Record<Ability, number>;

/** Challenge rating as written: "0", "1/8", "1/4", "1/2", "1" ... "30". */
export type CR = string;

export type Size = 'Tiny' | 'Small' | 'Medium' | 'Large' | 'Huge' | 'Gargantuan';

/** "at will", "1/day", "2/day", "3/day each", ... */
export type Frequency = string;

export interface SpellGroup {
  frequency: Frequency;
  spells: string[];
}

/** An augment (installed in the body, key NPCs only) or a tech item (carried, can be looted). */
export interface TechSource {
  name: string;
  /** Augment: body slot (arm, eye, spine...). Item: form and where it's carried. */
  slot: string;
  flavor: string;
  /** One ability, written in 5e action economy. Mutually exclusive with `spells`. */
  effect?: string;
  /** One small set of embedded spells. Mutually exclusive with `effect`. */
  spells?: SpellGroup[];
  /** What players notice before it fires / when it powers up. */
  tell: string;
}

export interface WeaponAttack {
  kind: 'weapon';
  name: string;
  range: 'melee' | 'ranged';
  ability: Ability;
  /** "reach 5 ft." or "range 30/120 ft." */
  reach: string;
  /** Damage dice without modifier, e.g. "2d6". */
  damageDice: string;
  damageType: string;
  /** Defaults to "one target". */
  target?: string;
  /** Extra text after the damage, e.g. "and the target must succeed on a DC 13 Strength saving throw...". */
  extra?: string;
}

export interface TextAction {
  kind: 'text';
  name: string;
  text: string;
}

export type Action = WeaponAttack | TextAction;

export interface NamedText {
  name: string;
  text: string;
}

export interface SkillProficiency {
  skill: string;
  expertise?: boolean;
}

export interface StatBlockSpec {
  cr: CR;
  size?: Size;
  hitDice: number;
  abilities: Abilities;
  armor: { ac: number; name?: string };
  speed?: string;
  /** Saving throw proficiencies (key NPCs only). */
  saves?: Ability[];
  skills?: SkillProficiency[];
  /** Extra senses before passive Perception, e.g. "darkvision 60 ft." */
  senses?: string[];
  languages?: string[];
  passives?: NamedText[];
  multiattack?: string;
  actions: Action[];
  bonusActions?: NamedText[];
  reactions?: NamedText[];
  /** Casting ability; required when any tech source carries spells. */
  spellcastingAbility?: Ability;
  /** Tech items carried (allowed for any NPC). */
  items?: TechSource[];
}

export interface Traits {
  appearance: string;
  distinctTrait: string;
  personality: string;
  speakingStyle: string;
  sampleLine: string;
  motivation: string;
  flaw: string;
  history: string;
  atTable: { looks: string; soundsLike: string; wants: string };
}

export interface NpcSpec {
  name: string;
  key: boolean;
  race: string;
  class: string;
  gender: string;
  faction?: string;
  location?: string;
  traits: Traits;
  stats: StatBlockSpec;
  /** Installed augments (key NPCs only). */
  augments?: TechSource[];
}

export interface GroupCreature {
  type: string;
  count: number;
  stats: StatBlockSpec;
}

export interface RosterEntry {
  name: string;
  raceGender: string;
  distinctTrait: string;
  quirk: string;
}

export interface GroupSpec {
  name: string;
  tactics: string[];
  creatures: GroupCreature[];
  roster: RosterEntry[];
}

/** What the user asked for; unset fields fall back to the skill's defaults. */
export interface GenerateRequest {
  mode: 'key' | 'standard' | 'group';
  cr?: CR;
  augmentCount?: number;
  itemCount?: number;
}

export interface Issue {
  level: 'error' | 'warning';
  path: string;
  message: string;
}
