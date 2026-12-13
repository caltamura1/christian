// Random tables for the Basic (free) generator: medieval tech with cyberpunk grit.
// Gear is reskinned standard 5e equipment; the only new mechanic is augments.
import type { Ability } from '@twt/npc-engine';

export type ArmorKind = 'none' | 'light' | 'medium' | 'heavy';
export type Casting = 'arcane' | 'divine' | 'charm';

export interface Archetype {
  id: string;
  label: string;
  /** Noun used in group creature names, e.g. "Thug" -> "Toll Thug". */
  noun: string;
  class: string;
  /** Default CR when the user leaves it blank. */
  cr: string;
  /** Ability priority, highest first. */
  priority: Ability[];
  armor: ArmorKind;
  shield?: boolean;
  weapons: string[];
  skills: string[];
  casting?: Casting;
  /** Fighting style used for group tactics. */
  style: 'melee' | 'ranged' | 'caster' | 'sneaky';
  passive?: 'sneak' | 'pack' | 'brave' | 'parry';
}

export const ARCHETYPES: Archetype[] = [
  { id: 'commoner', label: 'Shopkeeper / commoner', noun: 'Local', class: 'Commoner', cr: '0', priority: ['wis', 'cha', 'con', 'int', 'dex', 'str'], armor: 'none', weapons: ['rivet-knife'], skills: ['Insight', 'Persuasion'], style: 'melee' },
  { id: 'guard', label: 'Watch guard', noun: 'Guard', class: 'Fighter', cr: '1/8', priority: ['str', 'con', 'dex', 'wis', 'cha', 'int'], armor: 'medium', shield: true, weapons: ['arc-spear', 'gear-hammer'], skills: ['Perception'], style: 'melee' },
  { id: 'bandit', label: 'Street bandit', noun: 'Cutthroat', class: 'Rogue', cr: '1/8', priority: ['dex', 'con', 'str', 'cha', 'wis', 'int'], armor: 'light', weapons: ['chain-sabre-short', 'repeater-crossbow'], skills: ['Stealth'], style: 'ranged' },
  { id: 'acolyte', label: 'Chapel tech-acolyte', noun: 'Acolyte', class: 'Cleric', cr: '1/4', priority: ['wis', 'con', 'cha', 'int', 'dex', 'str'], armor: 'none', weapons: ['spark-staff'], skills: ['Medicine', 'Religion'], casting: 'divine', style: 'caster' },
  { id: 'scout', label: 'Rooftop scout / runner', noun: 'Runner', class: 'Ranger', cr: '1/2', priority: ['dex', 'wis', 'con', 'str', 'int', 'cha'], armor: 'light', weapons: ['rivet-knife', 'bolt-thrower'], skills: ['Perception', 'Stealth', 'Survival'], style: 'ranged' },
  { id: 'thug', label: 'Gang enforcer', noun: 'Thug', class: 'Fighter', cr: '1/2', priority: ['str', 'con', 'dex', 'cha', 'wis', 'int'], armor: 'light', weapons: ['cudgel', 'shock-maul'], skills: ['Intimidation'], style: 'melee', passive: 'pack' },
  { id: 'fixer', label: 'Fixer / information broker', noun: 'Fixer', class: 'Rogue', cr: '1', priority: ['cha', 'dex', 'int', 'wis', 'con', 'str'], armor: 'light', weapons: ['rivet-knife', 'pocket-repeater'], skills: ['Deception', 'Insight', 'Persuasion'], casting: 'charm', style: 'sneaky', passive: 'sneak' },
  { id: 'tinker', label: 'Tinker / rune-engineer', noun: 'Tinker', class: 'Artificer', cr: '1', priority: ['int', 'dex', 'con', 'wis', 'cha', 'str'], armor: 'light', weapons: ['gear-hammer', 'pocket-repeater'], skills: ['Arcana', 'Investigation'], casting: 'arcane', style: 'caster' },
  { id: 'captain', label: 'Gang boss / captain', noun: 'Boss', class: 'Fighter', cr: '2', priority: ['str', 'dex', 'con', 'cha', 'wis', 'int'], armor: 'medium', weapons: ['chain-saber', 'rivet-knife'], skills: ['Athletics', 'Deception', 'Intimidation'], style: 'melee', passive: 'parry' },
  { id: 'priest', label: 'Tech-priest', noun: 'Priest', class: 'Cleric', cr: '2', priority: ['wis', 'con', 'cha', 'str', 'int', 'dex'], armor: 'medium', weapons: ['gear-hammer'], skills: ['Medicine', 'Persuasion', 'Religion'], casting: 'divine', style: 'caster' },
  { id: 'knight', label: 'Guild champion / knight', noun: 'Champion', class: 'Paladin', cr: '3', priority: ['str', 'con', 'cha', 'wis', 'dex', 'int'], armor: 'heavy', weapons: ['shock-maul', 'bolt-thrower'], skills: ['Athletics', 'Persuasion'], style: 'melee', passive: 'brave' },
  { id: 'veteran', label: 'Mercenary veteran', noun: 'Merc', class: 'Fighter', cr: '3', priority: ['str', 'con', 'dex', 'wis', 'cha', 'int'], armor: 'heavy', weapons: ['chain-saber', 'bolt-thrower'], skills: ['Athletics', 'Perception'], style: 'melee' },
  { id: 'pitfighter', label: 'Pit fighter', noun: 'Brawler', class: 'Fighter', cr: '5', priority: ['str', 'dex', 'con', 'cha', 'wis', 'int'], armor: 'medium', shield: true, weapons: ['arc-spear'], skills: ['Athletics', 'Intimidation', 'Performance'], style: 'melee', passive: 'brave' },
  { id: 'mage', label: 'Rune-mage', noun: 'Arcanist', class: 'Wizard', cr: '6', priority: ['int', 'dex', 'con', 'wis', 'cha', 'str'], armor: 'none', weapons: ['rivet-knife'], skills: ['Arcana', 'History'], casting: 'arcane', style: 'caster' },
  { id: 'assassin', label: 'Assassin', noun: 'Knife', class: 'Rogue', cr: '8', priority: ['dex', 'con', 'int', 'wis', 'str', 'cha'], armor: 'light', weapons: ['chain-sabre-short', 'pocket-repeater'], skills: ['Acrobatics', 'Deception', 'Perception', 'Stealth'], style: 'sneaky', passive: 'sneak' },
];

export interface Weapon {
  name: string;
  /** The 5e weapon it reskins (for the DM's reference). */
  base: string;
  dice: string;
  type: string;
  range: 'melee' | 'ranged';
  reach: string;
  finesse?: boolean;
}

export const WEAPONS: Record<string, Weapon> = {
  'rivet-knife': { name: 'Rivet Knife', base: 'dagger', dice: '1d4', type: 'piercing', range: 'melee', reach: 'reach 5 ft.', finesse: true },
  'chain-saber': { name: 'Chain-Saber', base: 'longsword', dice: '1d8', type: 'slashing', range: 'melee', reach: 'reach 5 ft.' },
  'chain-sabre-short': { name: 'Chain-Shortblade', base: 'shortsword', dice: '1d6', type: 'piercing', range: 'melee', reach: 'reach 5 ft.', finesse: true },
  'shock-maul': { name: 'Shock Maul', base: 'maul', dice: '2d6', type: 'bludgeoning', range: 'melee', reach: 'reach 5 ft.' },
  'gear-hammer': { name: 'Gear-Hammer', base: 'warhammer', dice: '1d8', type: 'bludgeoning', range: 'melee', reach: 'reach 5 ft.' },
  'arc-spear': { name: 'Arc-Spear', base: 'spear', dice: '1d6', type: 'piercing', range: 'melee', reach: 'reach 5 ft.' },
  cudgel: { name: 'Lead Cudgel', base: 'mace', dice: '1d6', type: 'bludgeoning', range: 'melee', reach: 'reach 5 ft.' },
  'spark-staff': { name: 'Spark-Staff', base: 'quarterstaff', dice: '1d6', type: 'bludgeoning', range: 'melee', reach: 'reach 5 ft.' },
  'repeater-crossbow': { name: 'Repeater Crossbow', base: 'light crossbow', dice: '1d8', type: 'piercing', range: 'ranged', reach: 'range 80/320 ft.' },
  'pocket-repeater': { name: 'Pocket Repeater', base: 'hand crossbow', dice: '1d6', type: 'piercing', range: 'ranged', reach: 'range 30/120 ft.' },
  'bolt-thrower': { name: 'Bolt-Thrower', base: 'heavy crossbow', dice: '1d10', type: 'piercing', range: 'ranged', reach: 'range 100/400 ft.' },
};

export interface Armor { name: string; base: number; dexCap: number | null }

export const ARMOR: Record<ArmorKind, Armor[]> = {
  none: [{ name: '', base: 10, dexCap: null }],
  light: [
    { name: 'oiled leather', base: 11, dexCap: null },
    { name: 'riveted leather', base: 12, dexCap: null },
  ],
  medium: [
    { name: 'gear-mail shirt', base: 13, dexCap: 2 },
    { name: 'brigandine', base: 14, dexCap: 2 },
    { name: 'scrap half plate', base: 15, dexCap: 2 },
  ],
  heavy: [
    { name: 'ring mail', base: 14, dexCap: 0 },
    { name: 'chain harness', base: 16, dexCap: 0 },
    { name: 'clockwork splint', base: 17, dexCap: 0 },
    { name: 'brass plate', base: 18, dexCap: 0 },
  ],
};

/** Target HP and AC by CR, tuned to sit inside the Monster Manual NPC benchmarks. */
export const TARGETS: Record<string, { hp: number; ac: number; scores: number[] }> = {
  '0': { hp: 4, ac: 10, scores: [12, 11, 10, 10, 10, 9] },
  '1/8': { hp: 11, ac: 12, scores: [13, 12, 12, 10, 10, 9] },
  '1/4': { hp: 13, ac: 12, scores: [14, 12, 12, 11, 10, 9] },
  '1/2': { hp: 24, ac: 13, scores: [15, 13, 12, 11, 10, 9] },
  '1': { hp: 32, ac: 13, scores: [16, 13, 12, 12, 10, 9] },
  '2': { hp: 45, ac: 14, scores: [16, 14, 13, 12, 10, 10] },
  '3': { hp: 56, ac: 15, scores: [17, 14, 14, 12, 11, 10] },
  '4': { hp: 70, ac: 15, scores: [17, 15, 14, 12, 11, 10] },
  '5': { hp: 90, ac: 15, scores: [18, 15, 14, 12, 11, 10] },
  '6': { hp: 55, ac: 13, scores: [18, 15, 14, 13, 12, 10] },
  '7': { hp: 80, ac: 15, scores: [18, 16, 15, 13, 12, 10] },
  '8': { hp: 80, ac: 15, scores: [18, 16, 15, 13, 12, 10] },
};

export const BASIC_CRS = Object.keys(TARGETS);

export interface Race { name: string; small?: boolean; darkvision?: boolean; breath?: boolean; culture: Culture }
export type Culture = 'hearth' | 'stone' | 'grove' | 'ember' | 'tusk' | 'scale';

export const RACES: Race[] = [
  { name: 'Human', culture: 'hearth' },
  { name: 'Human', culture: 'hearth' },
  { name: 'Dwarf', darkvision: true, culture: 'stone' },
  { name: 'Elf', darkvision: true, culture: 'grove' },
  { name: 'Half-Elf', darkvision: true, culture: 'grove' },
  { name: 'Halfling', small: true, culture: 'hearth' },
  { name: 'Gnome', small: true, darkvision: true, culture: 'stone' },
  { name: 'Half-Orc', darkvision: true, culture: 'tusk' },
  { name: 'Tiefling', darkvision: true, culture: 'ember' },
  { name: 'Dragonborn', breath: true, culture: 'scale' },
];

export const GENDERS = ['Male', 'Female', 'Nonbinary'] as const;
export const GENDER_SHORT: Record<string, string> = { Male: 'M', Female: 'F', Nonbinary: 'NB' };

export const FIRST_NAMES: Record<Culture, Record<'Male' | 'Female' | 'Nonbinary', string[]>> = {
  hearth: {
    Male: ['Hesk', 'Bram', 'Tobin', 'Corwin', 'Aldo', 'Garrick', 'Piet', 'Royce', 'Edric', 'Lorne', 'Osric', 'Wendel'],
    Female: ['Ilse', 'Odile', 'Marta', 'Wren', 'Greta', 'Sabine', 'Hollis', 'Agnes', 'Mabry', 'Tamsin', 'Dagny', 'Petra'],
    Nonbinary: ['Ash', 'Rook', 'Sorrel', 'Linden', 'Fenn', 'Quill', 'Marlow', 'Jory'],
  },
  stone: {
    Male: ['Durgan', 'Thrain', 'Borik', 'Kazrek', 'Orsik', 'Brokk', 'Fargrim', 'Harbek'],
    Female: ['Helja', 'Vistra', 'Gunnloda', 'Ardra', 'Brena', 'Kathra', 'Riswynn', 'Tordis'],
    Nonbinary: ['Anvil', 'Cobb', 'Flint', 'Garnet', 'Smelt', 'Tally'],
  },
  grove: {
    Male: ['Aelar', 'Theren', 'Varis', 'Soveliss', 'Ivellios', 'Peren', 'Riardon', 'Galinndan'],
    Female: ['Naivara', 'Sariel', 'Lia', 'Valanthe', 'Keyleth', 'Mialee', 'Shava', 'Quelenna'],
    Nonbinary: ['Ielenia', 'Eryn', 'Silvan', 'Thia', 'Vale', 'Cael'],
  },
  ember: {
    Male: ['Akmenos', 'Damakos', 'Kairon', 'Mordai', 'Skamos', 'Leucis'],
    Female: ['Kallista', 'Nemeia', 'Orianna', 'Rieta', 'Bryseis', 'Makaria'],
    Nonbinary: ['Ash-of-Nine', 'Ember', 'Ruin', 'Vesper', 'Cinder', 'Tally-Mark'],
  },
  tusk: {
    Male: ['Dench', 'Krusk', 'Thokk', 'Holg', 'Ront', 'Gell'],
    Female: ['Vesna', 'Baggi', 'Ovak', 'Shautha', 'Volen', 'Engong'],
    Nonbinary: ['Grit', 'Tusk', 'Brann', 'Kor', 'Mugh', 'Sav'],
  },
  scale: {
    Male: ['Arjhan', 'Kriv', 'Medrash', 'Rhogar', 'Torinn', 'Ghesh'],
    Female: ['Akra', 'Biri', 'Kava', 'Sora', 'Thava', 'Harann'],
    Nonbinary: ['Nala', 'Shedinn', 'Pandjed', 'Verthi', 'Daar', 'Uadjit'],
  },
};

export const SURNAMES: Record<Culture, string[]> = {
  hearth: ['Varrow', 'Kettle', 'Marsh', 'Sallow', 'Cog', 'Ruhl', 'Ord', 'Blackwick', 'Tallow', 'Ashgrove', 'Pell', 'Harrowgate', 'Slake', 'Morrow'],
  stone: ['Ironfist', 'Coalbeard', 'Gearwright', 'Deepforge', 'Rivetson', 'Holderhek', 'Brassbottom'],
  grove: ['Amakiir', 'Galanodel', 'Liadon', 'Nailo', 'Siannodel', 'Ilphelkiir'],
  ember: ['of the Ninth Bell', 'Soot', 'Hollowlamp', 'Cinderveil', 'Ashwhisper'],
  tusk: ['Gutrender', 'Skullcleave', 'Halfjaw', 'Ironhide', 'Coldmaw'],
  scale: ['Kerrhylon', 'Clethtinthiallor', 'Daardendrian', 'Myastan', 'Yarjerit'],
};

/** Plain honorifics; never themed ranks. Used sometimes on older or senior NPCs. */
export const HONORIFICS = ['Old', 'Mother', 'Father', 'Sister', 'Brother', 'Captain', 'Lieutenant', 'Master'];

export const BUILDS = ['Broad and scarred', 'Rail-thin and twitchy', 'Short and solid', 'Tall and stooped', 'Wiry and quick-eyed', 'Heavyset and slow-moving', 'Compact and restless', 'Lanky with a limp', 'Barrel-chested and loud', 'Small and very still'];

export const CLOTHES = [
  'in a soot-stained work coat', 'in a patched guild tabard', 'in oil-black leathers', 'in a long coat lined with neon thread',
  'in a chapel smock stitched with rune-circuits', 'in a fur collar over riveted mail', 'in a stolen noble doublet gone grey',
  'in canvas overalls and brass goggles', 'in a hooded rain-cape', 'in layered scarves against the smog',
];

export const SENSES = [
  'Smells of lamp oil and brine.', 'Always smells faintly of ozone.', 'Boots squeak with every step.',
  'A clockwork tick follows them everywhere.', 'Leaves a trail of pipe smoke.', 'Their rings click against everything.',
  'Hums under their breath constantly.', 'Reeks of tannery dye.', 'Carries the sweet smell of chapel incense.', 'Coughs like a forge bellows.',
];

export const DISTINCT_TRAITS = [
  'Counts every coin twice, out loud.', 'Has a neon guild sigil tattooed across one eyelid.', 'Never sits with their back to a door.',
  'Taps a brass tooth when thinking.', 'Wears three different gloves and explains none of them.', 'Keeps a caged clockwork bird that sings when they lie.',
  'Laughs a beat too late at every joke.', 'Calls everyone "cousin".', 'Polishes the same rivet on their coat all conversation.',
  'Speaks to their weapon by name.', 'Has one eye replaced with a green glass lens (decorative, not an augment).', 'Writes everything down in a tiny ledger.',
  'Never finishes a meal.', 'Flinches at the sound of bells.', 'Smiles only with the left side of their face.', 'Keeps a lit arc-lantern on even in daylight.',
];

export const ADJECTIVES = [
  'Patient', 'Proud', 'Territorial', 'Jumpy', 'Charming', 'Bitter', 'Curious', 'Greedy', 'Loyal', 'Paranoid', 'Generous',
  'Vain', 'Blunt', 'Pious', 'Cynical', 'Cheerful', 'Cold', 'Restless', 'Methodical', 'Reckless',
];

export const BEHAVIORS = [
  'Repeats your last word back as a question.', 'Offers food before every negotiation.', 'Checks the exits before answering anything.',
  'Gives everyone a nickname within a minute.', 'Pays debts the same day, always in exact change.', 'Lies about small things for practice.',
  'Writes your name down when you annoy them.', 'Never says no; says "later" instead.', 'Touches their weapon whenever money is mentioned.',
  'Quotes chapel scripture, usually wrong.',
];

export const DELIVERY = [
  'Slow and low, never finishes a threat.', 'Fast, clipped, drops every second word.', 'Soft-spoken; you have to lean in.',
  'Loud and theatrical, speaks to the whole room.', 'Formal and old-fashioned, all "thee" and "aye".', 'Mumbles, then repeats the important part twice.',
  'Dry and flat; every joke sounds like a report.', 'Sing-song, like a market crier.', 'Hoarse whisper from old smoke damage.', 'Precise, counts things off on their fingers.',
];

export const SAMPLE_LINES = [
  'You could leave. People used to.', 'Coin first. Questions never.', 'I knew your face before you walked in.', 'That is a terrible idea. I love it.',
  'The cranes do not stop for funerals.', 'Say that again, slower, so I can remember it.', 'Everybody owes somebody. Who do you owe?',
  'Light the lantern. I want to see who I am talking to.', 'You are standing on my side of the street.', 'Bless the gears, they never ask why.',
  'Prices went up when you smiled.', 'I do not do favors. I do trades.',
];

export interface Motivation { long: string; short: string }
export const MOTIVATIONS: Motivation[] = [
  { long: 'Wants control of the night-shift cranes before the guild vote.', short: 'the night cranes' },
  { long: 'Wants enough coin to buy a sibling out of an indenture contract.', short: 'a sibling freed' },
  { long: 'Wants revenge on the engineer who sold them a faulty part.', short: 'revenge on an engineer' },
  { long: 'Wants a seat on the guild council and the respect that comes with it.', short: 'a council seat' },
  { long: 'Wants to find who has been stealing from the chapel reliquary.', short: 'the reliquary thief' },
  { long: 'Wants to get out of the city before a debt comes due.', short: 'out before the debt' },
  { long: 'Wants a rival gang off their street without starting a war.', short: 'the street back' },
  { long: 'Wants to recover a lost rune-circuit blueprint before someone sells it.', short: 'a lost blueprint' },
  { long: 'Wants proof that the watch captain is on a gang payroll.', short: 'proof of a bribe' },
  { long: 'Wants an augment they cannot afford and will do almost anything for it.', short: 'an augment' },
];

export const FLAWS = [
  'Cannot stand being laughed at.', 'Trusts anyone who pays in advance.', 'Drinks when nervous, and gets nervous easily.',
  'Will always take a bet, even a stupid one.', 'Owes money to someone dangerous.', 'Brags about secrets they should keep.',
  'Hates the guild more than they fear it.', 'Cannot resist shiny tech.', 'Abandons allies the moment a fight turns.',
  'Believes every chapel omen, even fake ones.', 'Keeps grudges for years.', 'Falls apart when someone mentions their family.',
];

export const ORIGINS: Record<string, string[]> = {
  default: [
    '{first} grew up in the shadow of the foundry district.', '{first} came to the city on a cargo barge with nothing but a name.',
    '{first} was raised by the chapel after the lamplighters found them.', '{first} spent ten years working the dock cranes.',
    '{first} was a guild apprentice until the guild threw them out.',
  ],
};
export const EVENTS = [
  'A rune-circuit fire took their workshop and most of their savings.', 'They once sold out a friend to the watch and still pay for it.',
  'A gang war on their street cost them a brother.', 'They won a fortune in the fighting pits and lost it the same week.',
  'They found a sealed crate of tech that should not exist.', 'A noble hired them once and never paid.',
];
export const HOOKS = [
  'Someone is paying for their silence, and they have not found out who.', 'The crate they hid is still missing from where they left it.',
  'A letter keeps arriving with no sender and the same three words.', 'They still do not know who tipped off the watch.',
  'The debt was bought by someone new, and that someone wants a meeting.', 'Their old partner was seen alive last month.',
];

export const FACTIONS = ['Dockside Union', 'Lamplighters Guild', 'Chapel of the Gear', 'Neon Saints', 'Foundry Watch', 'Brass Syndicate', 'Ash Market Traders'];
export const LOCATIONS = ['Lower Wharf', 'Foundry District', 'Ash Market', 'Chapel Row', 'The Undercroft', 'Lantern Bridge', 'Copperhill', 'The Stacks'];

export const GANG_PREFIX = ['Toll', 'Wharf', 'Soot', 'Neon', 'Chapel', 'Rivet', 'Smog', 'Lantern', 'Bridge', 'Gutter'];
export const GANG_NOUN = ['Gang', 'Crew', 'Patrol', 'Toll Gang', 'Ambush', 'Shakedown', 'Escort', 'Cell'];

export const TACTICS: Record<Archetype['style'], { open: string[]; protect: string[]; flee: string[] }> = {
  melee: {
    open: ['They block the narrowest way through and close in shoulder to shoulder.', 'They rush the nearest target and try to surround it.'],
    protect: ['They protect their cargo or toll box above everything else.', 'They keep anyone away from the one carrying the keys.'],
    flee: ['They flee once half of them drop.', 'They scatter if their leader goes down.'],
  },
  ranged: {
    open: ['They fire from cover on the rooftops and never stand still for long.', 'They open with a volley from the dark, then fall back a step.'],
    protect: ['They keep the street between themselves and anyone with a blade.', 'They guard the ladder up to their perch.'],
    flee: ['They vanish into the alleys when a melee fighter reaches them.', 'They retreat once their ammunition runs low.'],
  },
  caster: {
    open: ['They hang back and fire tech first, while the others hold the line.', 'They spark their tech before the fight starts to show they are armed.'],
    protect: ['They protect the one holding the spell tech.', 'They guard the chapel doors.'],
    flee: ['They pull back once their tech is spent.', 'They surrender if their tech is taken.'],
  },
  sneaky: {
    open: ['They strike from hiding and pick the weakest target.', 'One distracts while the others circle behind.'],
    protect: ['They protect their way out above all else.', 'They keep the stolen goods moving between them.'],
    flee: ['They flee the moment the odds turn.', 'They split up and run in different directions.'],
  },
};

export const QUIRKS = [
  '"Coin or swim."', 'Counts out loud.', 'Never blinks first.', 'Runs first.', 'Whistles through missing teeth.', '"Toll\'s doubled. Weather."',
  'Spits before every fight.', 'Sings dock songs, badly.', 'Keeps glancing at the boss.', '"Not my street, not my problem."',
  'Hums a chapel hymn.', 'Laughs at everything.',
];

// ---------- Tech sources ----------

export interface AugmentTemplate {
  name: string;
  slot: string;
  flavor: string;
  /** {dc} {save} {prof} {first} {heal} placeholders are filled from the NPC's stats. */
  effect: string;
  tell: string;
}

export const EFFECT_AUGMENTS: AugmentTemplate[] = [
  { name: 'Crane-Grip Arm', slot: 'arm', flavor: 'A brass forearm geared for hauling anchor chain.', effect: 'Bonus action, Recharge 5-6: {first} grapples a creature within 5 ft. (escape DC {dc}).', tell: 'The gears wind up with a rising whine.' },
  { name: 'Piston Fist', slot: 'arm', flavor: 'A steam piston bolted along the forearm bone.', effect: 'Bonus action, Recharge 5-6: {first} shoves a creature within 5 ft. up to 15 ft. away (Strength save DC {dc}).', tell: 'A hiss of steam vents from the elbow.' },
  { name: 'Lens Array', slot: 'eye', flavor: 'Three stacked glass lenses that turn on tiny gears.', effect: 'Passive: {first} has advantage on Wisdom (Perception) checks that rely on sight and sees in darkness out to 60 ft.', tell: 'The lenses click and iris as they focus.' },
  { name: 'Reflex Coil', slot: 'spine', flavor: 'A copper coil wound around the spine under the skin.', effect: 'Reaction, 1/day: when hit by an attack, {first} adds +3 to AC against it, possibly causing a miss.', tell: 'A blue crackle runs up their back.' },
  { name: 'Rivet Hide', slot: 'skin', flavor: 'Overlapping rivets set into the skin of the chest and arms.', effect: 'Passive: {first} has resistance to lightning damage.', tell: 'Sparks skitter harmlessly across the rivets.' },
  { name: 'Spring Greaves', slot: 'legs', flavor: 'Spring-loaded shins built from cart suspension.', effect: 'Bonus action, Recharge 5-6: {first} leaps up to 20 ft. without provoking opportunity attacks.', tell: 'A deep metallic twang just before the jump.' },
  { name: 'Second-Wind Pump', slot: 'heart', flavor: 'A brass pump that shoves alchemical tonic into the blood.', effect: 'Bonus action, 1/day: {first} regains {heal} hit points.', tell: 'Their skin flushes red and their breathing slows.' },
  { name: 'Smoke Bellows', slot: 'lungs', flavor: 'Bellows lungs that store foundry smoke.', effect: 'Action, Recharge 5-6: {first} exhales soot in a 15-ft. cone. Each creature there must succeed on a DC {dc} Constitution saving throw or be blinded until the end of its next turn.', tell: 'Their chest swells and grey smoke leaks from their teeth.' },
  { name: 'Whisper Coil', slot: 'ear', flavor: 'A brass coil behind the ear that amplifies everything.', effect: 'Passive: {first} has advantage on Wisdom (Insight) checks and can\'t be surprised while conscious.', tell: 'They tilt their head toward sounds no one else hears.' },
  { name: 'Clamp Jaw', slot: 'jaw', flavor: 'A reinforced steel jaw on a ratchet hinge.', effect: 'Bonus action, Recharge 5-6: {first} bites a grappled creature for 7 (2d6) piercing damage.', tell: 'The ratchet clicks as the jaw opens too wide.' },
];

export const SPELL_AUGMENTS = [
  { name: 'Static Heart', slot: 'heart', flavor: 'A rune-circuit coil stitched beside the heart.', tell: 'Their veins glow faint blue for a breath.' },
  { name: 'Rune-Circuit Palm', slot: 'hand', flavor: 'Silver circuitry etched into the palm and fingers.', tell: 'The lines on their palm light up one by one.' },
  { name: 'Choir Throat', slot: 'throat', flavor: 'A brass voice-box with chapel glyphs on the plating.', tell: 'Their voice gains a second, metallic harmony.' },
  { name: 'Glyph Spine', slot: 'spine', flavor: 'Runes burned into vertebral plates.', tell: 'Light bleeds through the back of their coat.' },
];

export const SPELL_ITEMS = [
  { name: 'Spark-Lantern', slot: 'lantern, hung from the belt', flavor: 'An arc-lantern with a rune-circuit filament.', tell: 'The lantern flares white and buzzes.' },
  { name: 'Wand-Rod', slot: 'brass rod, holstered at the hip', flavor: 'A rod of stacked copper rings capped with quartz.', tell: 'The rings spin and hum before it fires.' },
  { name: 'Rune-Gauntlet', slot: 'gauntlet, worn on the right hand', flavor: 'A heavy glove of plates covered in glowing runes.', tell: 'The runes light up knuckle by knuckle.' },
  { name: 'Censer-Engine', slot: 'censer, swung on a chain', flavor: 'A chapel censer with a tiny furnace inside.', tell: 'Sweet smoke pours out and turns gold.' },
  { name: 'Mask of Faces', slot: 'porcelain mask, worn on a cord', flavor: 'A cracked porcelain mask full of tiny lenses.', tell: 'The lenses rotate and the mask seems to smile.' },
];

/** Spells by casting style and max spell level. Level 0 = cantrips (used at will). */
export const SPELLS: Record<Casting, string[][]> = {
  arcane: [
    ['fire bolt', 'ray of frost', 'shocking grasp', 'mage hand', 'minor illusion'],
    ['magic missile', 'shield', 'thunderwave', 'burning hands', 'sleep'],
    ['misty step', 'scorching ray', 'hold person', 'shatter', 'invisibility'],
    ['fireball', 'lightning bolt', 'counterspell', 'haste', 'fly'],
  ],
  divine: [
    ['sacred flame', 'guidance', 'light', 'thaumaturgy', 'spare the dying'],
    ['cure wounds', 'bless', 'command', 'healing word', 'guiding bolt'],
    ['hold person', 'spiritual weapon', 'lesser restoration', 'silence'],
    ['spirit guardians', 'revivify', 'dispel magic', 'mass healing word'],
  ],
  charm: [
    ['vicious mockery', 'minor illusion', 'mage hand', 'message'],
    ['charm person', 'disguise self', 'silent image', 'hideous laughter'],
    ['suggestion', 'invisibility', 'darkness', 'mirror image'],
    ['hypnotic pattern', 'fear', 'major image'],
  ],
};

export const CASTING_ABILITY: Record<Casting, Ability> = { arcane: 'int', divine: 'wis', charm: 'cha' };
