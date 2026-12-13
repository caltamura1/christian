import type { GroupSpec, NpcSpec } from '../src';

export const keyNpc = (): NpcSpec => ({
  name: 'Hesk Varrow',
  key: true,
  race: 'Human',
  class: 'Fighter',
  gender: 'Male',
  faction: 'Dockside Union',
  location: 'Lower Wharf',
  traits: {
    appearance: 'Broad and scarred, in a soot-stained brigandine. Smells of lamp oil and brine.',
    distinctTrait: 'His left arm ticks like a clock when he is lying.',
    personality: 'Patient, proud, territorial. Counts coins twice in front of whoever paid him.',
    speakingStyle: 'Slow and low, never finishes a threat.',
    sampleLine: 'You could leave. People used to.',
    motivation: 'Wants control of the night shift cranes before the guild vote.',
    flaw: 'Cannot stand being laughed at.',
    history: 'Hesk ran cargo for the Union for twenty years. A crane collapse took his arm and his brother. He blames the guild engineers. Someone paid for his new arm, and he has not found out who.',
    atTable: { looks: 'scarred dockhand with a ticking brass arm', soundsLike: 'slow, low, unfinished threats', wants: 'the night cranes' },
  },
  stats: {
    cr: '3',
    hitDice: 9,
    abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 12, cha: 13 },
    armor: { ac: 15, name: 'brigandine' },
    saves: ['str', 'con'],
    skills: [{ skill: 'Intimidation' }, { skill: 'Athletics' }],
    languages: ['Common', 'Dock Cant'],
    multiattack: 'Hesk makes two Shock Maul attacks.',
    actions: [
      { kind: 'weapon', name: 'Shock Maul', range: 'melee', ability: 'str', reach: 'reach 5 ft.', damageDice: '2d6', damageType: 'bludgeoning' },
    ],
    spellcastingAbility: 'cha',
  },
  augments: [
    {
      name: 'Crane-Grip Arm', slot: 'arm', flavor: 'A brass forearm geared for hauling anchor chain.',
      effect: 'Bonus action, Recharge 5-6: Hesk grapples a creature within 5 ft. (escape DC 13).',
      tell: 'The gears wind up with a rising whine.',
    },
    {
      name: 'Static Heart', slot: 'heart', flavor: 'A rune-circuit coil stitched beside his heart.',
      spells: [{ frequency: '1/day', spells: ['thunderwave'] }],
      tell: 'His veins glow faint blue for a breath.',
    },
  ],
});

export const encounter = (): GroupSpec => ({
  name: 'Wharf Toll Gang',
  tactics: [
    'Two thugs block the gangway while the bandits fire repeaters from the stacks.',
    'They protect the toll box above everything else.',
    'They flee once the thugs drop.',
  ],
  creatures: [
    {
      type: 'Toll Thug', count: 2,
      stats: {
        cr: '1/2', hitDice: 5, abilities: { str: 15, dex: 11, con: 14, int: 10, wis: 10, cha: 11 },
        armor: { ac: 11, name: 'leather' }, skills: [{ skill: 'Intimidation' }], languages: ['Common'],
        multiattack: 'The thug makes two Cudgel attacks.',
        actions: [{ kind: 'weapon', name: 'Cudgel', range: 'melee', ability: 'str', reach: 'reach 5 ft.', damageDice: '1d6', damageType: 'bludgeoning' }],
      },
    },
    {
      type: 'Repeater Bandit', count: 3,
      stats: {
        cr: '1/8', hitDice: 2, abilities: { str: 11, dex: 12, con: 12, int: 10, wis: 10, cha: 10 },
        armor: { ac: 12, name: 'leather' }, languages: ['Common'],
        actions: [{ kind: 'weapon', name: 'Repeater Crossbow', range: 'ranged', ability: 'dex', reach: 'range 30/120 ft.', damageDice: '1d6', damageType: 'piercing' }],
      },
    },
  ],
  roster: [
    { name: 'Bram Kettle', raceGender: 'Dwarf / M', distinctTrait: 'Missing two teeth, whistles', quirk: '"Toll\'s doubled. Weather."' },
    { name: 'Odile Marsh', raceGender: 'Human / F', distinctTrait: 'Neon guild tattoo on her neck', quirk: 'Never blinks first' },
    { name: 'Pip Sallow', raceGender: 'Halfling / M', distinctTrait: 'Crossbow bigger than he is', quirk: 'Counts out loud' },
    { name: 'Vesna Ruhl', raceGender: 'Half-Orc / F', distinctTrait: 'Clockwork earring', quirk: '"Coin or swim."' },
    { name: 'Tam Ord', raceGender: 'Human / M', distinctTrait: 'Coughs soot', quirk: 'Runs first' },
  ],
});
