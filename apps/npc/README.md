# NPC Generator app (tallwall.tech/npc/)

Static Vite + TypeScript page for the **D&D / Cyberpunk NPC Generator**.

- **Basic** (this app, public): random tables in `src/tables.ts` -> `src/generate.ts` builds a spec ->
  `@twt/npc-engine` validates it and renders the Markdown. Specs with rule errors are rerolled
  automatically, so users only ever see valid NPCs. Results are reproducible from their seed.
- **Advanced** (later, sign-in): same engine, writing by OpenAI through `/api/npc`.

| File | What it does |
|---|---|
| `src/tables.ts` | Roles (Monster Manual benchmark per role), reskinned gear, names, traits, augment/item templates, spells |
| `src/generate.ts` | Options + tables -> spec; picks stats to hit the CR targets; validate + retry |
| `src/preview.ts` | Safe Markdown -> HTML preview (escapes everything first) |
| `src/main.ts` | Form, tabs, copy, download, reroll |

```bash
npm run dev      # http://localhost:5173/npc/
npm test         # bulk generation tests: every role x CR x race must be valid
npm run build    # -> dist/, deployed to s3://<bucket>/npc/
```
