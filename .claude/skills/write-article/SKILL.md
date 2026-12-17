---
name: write-article
description: Editorial rulebook for Armor and Arrows. Use when writing, rewriting, restructuring, translating or reviewing any article in src/content/docs (objections, questions about Islam, evidence pages, people, key verses), when adding or fixing citations and bibliography entries, or when deciding where a new topic belongs in the site structure.
---

# Writing for Armor and Arrows

Armor and Arrows helps Christians answer difficult questions about their faith and raise well-founded questions about the claims of Islam (and, in a section still being written, atheism). Readers use it to prepare for debates and street conversations. The site is published in English and Dutch. Most readers are Dutch; the English pages are also shared on social media.

Every article must work for two readers at once:

1. **The Christian preparing for a conversation.** They need the short answer quickly and the full argument when challenged.
2. **The thoughtful Muslim or atheist reading over their shoulder.** They must recognise their own position as fairly stated, and find every claim traceable to a source.

If the second reader would call a page a caricature, it fails, however strong the argument.

## Before you start

Read the reference files that apply:

| Task | Read |
|---|---|
| Any writing or rewriting | `references/style-guide.md` |
| Building or restructuring a page | `references/page-templates.md` |
| Quotes, citations, bibliography | `references/citations.md` |
| Finishing or reviewing a page | `references/checklist.md` |

## Where things live

- **Pages:** `src/content/docs/<locale>/<section>/<group>/<slug>.md`. English is `en/`, Dutch is `nl/` (same path and slug as the English page).
- **Structure and sidebar labels:** `src/navigation.mjs`. A new group is added there and as a folder. A group holds either pages or subgroups, never both.
- **Bibliography:** `src/data/bibliography.yaml`, the only place sources are described.
- **Images:** `src/assets/images/`, referenced with a relative path.
- **Original Obsidian notes:** `~/Documents/Muslims and Christians/`, the original notes most pages were converted from (same topics, original titles). Read-only: never edit the vault.

Sections, and what belongs in each:

| Section | `kind` | Contains |
|---|---|---|
| `start-here` | guide | About, how to use the site, conversation guidance |
| `foundations` | evidence | The positive case: reliability of the Bible, archaeology, historical witnesses |
| `answering-objections` | objection | Objections to Christianity (mostly from Muslims), answered |
| `questioning-islam` | challenge | Questions about the claims of Islam |
| `answering-atheism` | objection | Atheist objections, answered |
| `toolkit` | reference | Quick answers, questions to ask, key verses, comparisons |
| `library` | reference | Bibliography, people, glossary |

Deciding where a topic goes: if it *defends* Christianity it goes in Foundations (positive evidence) or Answering objections (a response to a specific objection). If it *questions* Islam it goes in Questioning Islam. One topic gets one page. Link to it instead of repeating it.

## Rewriting a draft page (`status: draft`)

Most draft pages were converted automatically from Obsidian and still carry the original wording. To rewrite one:

1. **Read** the page, the original note in the vault if anything looks lost, and the pages it links to.
2. **Inventory before changing.** List every argument, quotation, source and link in the page. All of them must survive the rewrite, or be named in your summary as deliberately removed, with the reason.
3. **Restructure** to the template for its `kind` (`references/page-templates.md`). Fill `question`, `answer`, `description` and `related`.
4. **Rewrite the prose** to the style guide: neutral, precise, attributed. Keep the author's arguments and conclusions. Change how they are expressed, not what they claim.
5. **Fix the sources** (`references/citations.md`):
   - Give every quotation a typed block.
   - Move APA-style text out of captions and into `bibliography.yaml` with a `cite` attribute.
   - Restructure any `review: true` bibliography entry you touch.
6. **Never invent anything.** Don't add a source, quotation, page number, hadith number or date you can't see in the page, the vault or the bibliography. Where a claim needs a source that isn't there, add `<!-- TODO(source): what is needed -->` and list it in your summary. Where a quotation or fact looks wrong, add `<!-- CHECK: why -->` and list it.
7. **Set `status: review`.** Only the author sets `final`.
8. **Build** with `npm run build`. Fix any `[citations] Unknown source` warning.
9. **Report** to the author:
   - what changed structurally
   - anything removed and why
   - every TODO and CHECK
   - suggested `related` links
   - any change in meaning you were unsure about

Work one page, or one small group, at a time. The author approves each before the next.

## Writing a new page

Same steps without the inventory. Pick the section and group first; add a group in `src/navigation.mjs` only when no existing group fits. Choose the slug carefully: it becomes a permanent URL.

## Translating to Dutch

Create the file at the same path under `nl/`. Translate frontmatter (`title`, `description`, `question`, `answer`), headings and prose. Keep slugs, citation keys and directive names in English. Replace Bible quotations with the Dutch translation named in the style guide, and say which one in the caption. Never machine-translate scripture. Captions and labels translate automatically.

## Reviewing

For an independent check against this rulebook, use the `article-reviewer` agent. It reports problems without editing.
