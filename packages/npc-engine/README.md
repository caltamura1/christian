# @twt/npc-engine

Rules engine for the **D&D / Cyberpunk NPC Generator** (`tallwall.tech/npc/`).
It implements the `dnd-npc-generator` skill: a generator (random tables in Basic, OpenAI in Advanced)
produces a *spec*, and this package derives every number, enforces the setting rules and renders
the Obsidian Markdown.

```
spec (creative choices) ──► validateNpc / validateGroup ──► renderNpc / renderGroup ──► .md
```

| File | What it does |
|---|---|
| `src/types.ts` | Spec shapes: `NpcSpec`, `GroupSpec`, `StatBlockSpec`, `TechSource` |
| `src/rules.ts` | 5e math (modifiers, proficiency by CR, HP, damage, DC, XP), benchmarks, skill defaults |
| `src/validate.ts` | Setting rules: augments key-only, all spells from a tech source, one effect per source, tells, benchmark drift |
| `src/render.ts` | Exact NPC and group Markdown templates, safe file names that never overwrite |

The generators never write numbers. They choose ability scores, hit dice, armor, dice and spells;
the engine computes HP, bonuses, DCs and XP so the math is always right.

## Commands (from the repo root)

```bash
npm install          # once
npm test             # run the tests
npm run typecheck    # TypeScript check
```
