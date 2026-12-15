# Armor and Arrows

Christian apologetics site (answers to objections, questions about Islam, and a work-in-progress section on atheism), built with Astro + Starlight. English (`en`) and Dutch (`nl`); most readers are Dutch. It replaces an Obsidian Publish site, and the author no longer uses Obsidian.

## Commands

- `npm run dev` – dev server (draft pages visible)
- `npm run build` – production build plus Pagefind search index. Watch for `[citations] Unknown source` warnings
- `npm run migrate` – re-import from the Obsidian vault (`~/Documents/Muslims and Christians`, read-only). Skips any page whose `status` is no longer `migrated`

## Writing content

**Always use the `write-article` skill** (`.claude/skills/write-article/`) when writing, rewriting, translating or restructuring pages, citations or the bibliography. Use the `article-reviewer` agent to review a page before the author approves it.

Key rules (the full ones are in the skill):
- Neutral, academic tone. State opposing views at their strongest. Never invent sources or quotations.
- Typed quotation blocks: `:::bible[ref]`, `:::quran`, `:::hadith`, `:::tafsir`, `:::source`, `:::term`.
- Chicago notes: `[@key, locator]`. Every source is described once, in `src/data/bibliography.yaml`.
- Editorial `status`: migrated → draft → review → final. Only the author sets `final`.

## Code map

- `src/navigation.mjs` – sections, groups and sidebar labels (en/nl): the site structure
- `src/content/docs/<locale>/…` – pages; `src/content.config.ts` – frontmatter schema
- `src/plugins/` – remark/rehype plugins for quotes, citations and the footnote label
- `src/lib/bibliography.mjs` – Chicago formatter (notes, short notes, bibliography)
- `src/components/` – the MarkdownContent override (question, short answer, related), section overviews, quick answers, glossary, bibliography
- `src/styles/` – theme (colours, fonts) and content styles
- `scripts/migrate/` – vault → Starlight converter, `mapping.yaml` (old path → new place and title), `report.md`

Markdown runs through `unified()` from `@astrojs/markdown-remark` (Astro 7's default engine doesn't run remark plugins). Keep it that way unless you port the plugins.
