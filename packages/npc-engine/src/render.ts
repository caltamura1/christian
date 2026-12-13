// Renders specs into the exact Obsidian Markdown templates from the dnd-npc-generator skill.
import {
  ABILITIES, ABILITY_NAMES, abilityMod, attackBonus, damageText, formatXP, hitPoints,
  proficiencyByCR, signed, skillBonus, spellSaveDC, xpByCR,
} from './rules';
import type { GroupSpec, NpcSpec, StatBlockSpec, TechSource } from './types';

const yamlValue = (v: string | undefined) => {
  if (!v) return '';
  return /[:#\[\]{},&*!|>'"%@`]/.test(v) || v.trim() !== v ? JSON.stringify(v) : v;
};

function techSection(src: TechSource): string {
  const effect = src.spells?.length ? 'Embedded spells: see Spellcasting' : src.effect;
  return [`### ${src.name} (${src.slot})`, `*${src.flavor}*`, `**Effect:** ${effect}`, `**Tell:** ${src.tell}`].join('\n');
}

function spellcastingSection(stats: StatBlockSpec, sources: { src: TechSource; kind: 'augment' | 'item' }[]): string | null {
  const casting = sources.filter((s) => s.src.spells?.length);
  if (!casting.length || !stats.spellcastingAbility) return null;
  const score = stats.abilities[stats.spellcastingAbility];
  const dc = spellSaveDC(stats.cr, score);
  const hit = attackBonus(stats.cr, score);
  const lines = casting.map(({ src, kind }) => {
    const groups = src.spells!.map((g) => `${g.frequency}: ${g.spells.join(', ')}`).join('; ');
    return `- **${src.name} (${kind}):** ${groups}`;
  });
  return [
    '### Spellcasting',
    `${ABILITY_NAMES[stats.spellcastingAbility]}, spell save DC ${dc}, ${signed(hit)} to hit with spell attacks.`,
    ...lines,
  ].join('\n');
}

/** The stat block body: from the AC line through Actions/Spellcasting. */
export function renderStatBlock(stats: StatBlockSpec, augments: TechSource[] = []): string {
  const { cr, abilities } = stats;
  const prof = proficiencyByCR(cr);
  const hp = hitPoints(stats.hitDice, abilities.con, stats.size);
  const armor = stats.armor.name ? `${stats.armor.ac} (${stats.armor.name})` : `${stats.armor.ac}`;
  const out: string[] = [];

  out.push(`**AC** ${armor} · **HP** ${hp.text} · **Speed** ${stats.speed ?? '30 ft.'}`, '');
  out.push('| STR | DEX | CON | INT | WIS | CHA |', '|:-:|:-:|:-:|:-:|:-:|:-:|');
  out.push(`| ${ABILITIES.map((a) => `${abilities[a]} (${signed(abilityMod(abilities[a]))})`).join(' | ')} |`, '');

  if (stats.saves?.length) {
    const saves = ABILITIES.filter((a) => stats.saves!.includes(a))
      .map((a) => `${a[0].toUpperCase()}${a.slice(1)} ${signed(abilityMod(abilities[a]) + prof)}`);
    out.push(`**Saving Throws** ${saves.join(', ')}`);
  }
  if (stats.skills?.length) {
    const skills = [...stats.skills].sort((x, y) => x.skill.localeCompare(y.skill))
      .map((s) => `${s.skill} ${signed(skillBonus(cr, abilities, s.skill, s.expertise))}`);
    out.push(`**Skills** ${skills.join(', ')}`);
  }
  const perception = stats.skills?.find((s) => s.skill === 'Perception');
  const passive = 10 + (perception ? skillBonus(cr, abilities, 'Perception', perception.expertise) : abilityMod(abilities.wis));
  const senses = [...(stats.senses ?? []), `passive Perception ${passive}`].join(', ');
  out.push(`**Senses** ${senses} · **Languages** ${stats.languages?.length ? stats.languages.join(', ') : '—'}`);
  out.push(`**CR** ${cr} (${formatXP(xpByCR(cr))} XP) · **Proficiency** ${signed(prof)}`);

  if (stats.passives?.length) {
    out.push('', ...stats.passives.map((p) => `***${p.name}.*** ${p.text}`));
  }

  out.push('', '### Actions');
  if (stats.multiattack) out.push(`***Multiattack.*** ${stats.multiattack}`);
  for (const a of stats.actions) {
    if (a.kind === 'text') {
      out.push(`***${a.name}.*** ${a.text}`);
      continue;
    }
    const score = abilities[a.ability];
    const dmg = damageText(a.damageDice, abilityMod(score));
    const label = a.range === 'melee' ? 'Melee Weapon Attack' : 'Ranged Weapon Attack';
    const extra = a.extra ? ` ${a.extra}` : '';
    out.push(`***${a.name}.*** *${label}:* ${signed(attackBonus(cr, score))} to hit, ${a.reach}, ${a.target ?? 'one target'}. *Hit:* ${dmg.text} ${a.damageType} damage.${extra}`);
  }
  if (stats.bonusActions?.length) out.push('', '### Bonus Actions', ...stats.bonusActions.map((b) => `***${b.name}.*** ${b.text}`));
  if (stats.reactions?.length) out.push('', '### Reactions', ...stats.reactions.map((r) => `***${r.name}.*** ${r.text}`));

  const sources = [
    ...augments.map((src) => ({ src, kind: 'augment' as const })),
    ...(stats.items ?? []).map((src) => ({ src, kind: 'item' as const })),
  ];
  const spells = spellcastingSection(stats, sources);
  if (spells) out.push('', spells);
  return out.join('\n');
}

export function renderNpc(npc: NpcSpec): string {
  const t = npc.traits;
  const augments = npc.key ? npc.augments ?? [] : [];
  const items = npc.stats.items ?? [];
  const front = [
    '---', 'type: npc', `key: ${npc.key}`, `race: ${yamlValue(npc.race)}`, `class: ${yamlValue(npc.class)}`,
    `gender: ${yamlValue(npc.gender)}`, `cr: ${JSON.stringify(npc.stats.cr)}`, `faction: ${yamlValue(npc.faction)}`,
    `location: ${yamlValue(npc.location)}`, `tags: [${npc.key ? 'npc, key-npc' : 'npc'}]`, '---',
  ];
  const body = [
    `# ${npc.name}`,
    `*${npc.race} ${npc.class} · ${npc.gender} · CR ${npc.stats.cr} · ${npc.key ? 'Key NPC' : 'Standard NPC'}*`,
    '',
    `> **At the table:** ${t.atTable.looks} · ${t.atTable.soundsLike} · ${t.atTable.wants}`,
    '',
    '## Traits',
    `- **Appearance:** ${t.appearance}`,
    `- **Distinct trait:** ${t.distinctTrait}`,
    `- **Personality:** ${t.personality}`,
    `- **Speaking style:** ${t.speakingStyle} *"${t.sampleLine.replace(/^"|"$/g, '')}"*`,
    `- **Motivation:** ${t.motivation}`,
    `- **Flaw:** ${t.flaw}`,
    '',
    '## History',
    t.history,
    '',
    '## Stat Block',
    renderStatBlock(npc.stats, augments),
  ];
  if (augments.length) body.push('', '## Augments', augments.map(techSection).join('\n\n'));
  if (items.length) body.push('', '## Tech Items', items.map(techSection).join('\n\n'));
  return [...front, ...body].join('\n') + '\n';
}

export function renderGroup(group: GroupSpec): string {
  const rows = group.creatures.map((c) => {
    const xp = xpByCR(c.stats.cr);
    return `| ${c.type} | ${c.count} | ${c.stats.cr} | ${formatXP(xp)} | ${formatXP(xp * c.count)} |`;
  });
  const out = [
    '---', 'type: encounter', 'tags: [encounter]', '---',
    `# ${group.name}`,
    '| Creature | Count | CR | XP each | XP total |',
    '|---|---|---|---|---|',
    ...rows,
    '',
    '## Tactics',
    ...group.tactics.map((t) => `- ${t}`),
  ];
  for (const c of group.creatures) out.push('', `## Stat Block: ${c.type}`, renderStatBlock(c.stats));
  for (const c of group.creatures) {
    if (c.stats.items?.length) out.push('', `## Tech Items: ${c.type}`, c.stats.items.map(techSection).join('\n\n'));
  }
  out.push(
    '', '## Roster',
    '| Name | Race / Gender | Distinct trait | Quirk or line |',
    '|---|---|---|---|',
    ...group.roster.map((r) => `| ${r.name} | ${r.raceGender} | ${r.distinctTrait} | ${r.quirk} |`),
  );
  return out.join('\n') + '\n';
}

/** Letters, digits, spaces, hyphens and underscores only. */
export function safeName(name: string): string {
  return name.normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 _-]/g, '').replace(/\s+/g, ' ').trim() || 'Unnamed';
}

/** `<Name>.md` or `Encounter - <Name>.md`; never overwrites: adds " 2", " 3"... if taken. */
export function fileName(name: string, kind: 'npc' | 'group', existing: Iterable<string> = []): string {
  const taken = new Set(Array.from(existing, (n) => n.toLowerCase()));
  const base = kind === 'group' ? `Encounter - ${safeName(name)}` : safeName(name);
  let candidate = `${base}.md`;
  for (let i = 2; taken.has(candidate.toLowerCase()); i++) candidate = `${base} ${i}.md`;
  return candidate;
}
