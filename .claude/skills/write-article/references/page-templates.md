# Page templates

Every article follows the template for its `kind`. The site renders `question` and `answer` above the article and `related` below it, so they never appear in the body. Notes (footnotes) are generated from citations and always come last.

Body text starts with a short introduction paragraph, with no heading above it.

## Frontmatter (all pages)

```yaml
---
title: Did Jesus ever claim to be God?        # the question, sentence case, < 70 chars
description: How Jesus identified himself with God in his words and actions, and how his hearers understood him.   # ≤ 155 chars
question: Show me where Jesus said "I am God, worship me."   # objection / challenge pages
answer: >-                                     # ≤ 60 words, stands alone
  Jesus did not use that sentence, but he claimed what only God can claim: to forgive sins,
  to share God's glory, to receive worship and to be the "I am". His hearers understood this
  as a claim to deity, which is why they accused him of blasphemy.
kind: objection                                # guide | evidence | objection | challenge | reference
status: review                                 # migrated | draft | review | final (only the author sets final)
related:                                       # 2–4 slugs without locale
  - answering-objections/about-jesus/how-can-jesus-have-a-god
  - answering-objections/about-god/is-the-trinity-biblical
sidebar:
  order: 1                                     # position within its group
---
```

Keep `source` (the original Obsidian path) on migrated pages; it helps the review.

## `objection`: answering an objection to Christianity

```markdown
Introduction: who raises this objection, in what form, and why it matters. One paragraph.

## The objection
State it at its strongest. Quote the passage(s) it rests on in typed blocks. Attribute it
("Muslim apologists such as … argue [@key]").

## <Thematic heading 1>          e.g. "What Jesus claimed about himself"
## <Thematic heading 2>          e.g. "How his hearers understood him"
The answer, built up in steps. Each step: claim → evidence (quoted) → explanation.
Distinguish what the text says from interpretation.

## Common replies
### "<Reply as people phrase it>"
Response. Repeat for the 1–3 replies most often heard.

## Conclusion
One or two paragraphs. No new evidence.

## Key texts
- John 8:58 – "Before Abraham was, I am"
- …  (3–6 references to remember, one line each)
```

### Variant: Bible difficulty (`answering-objections/bible-difficulties/*`)

```markdown
Introduction: the apparent contradiction in one sentence.

## The passages
Both (or all) passages in typed blocks, one after another.

## Resolution
The explanation: textual (copyist error, numerals), contextual, linguistic or harmonisation.
Say which kind it is, and cite commentators or textual scholars where you rely on them.

## Conclusion
```

## `challenge`: a question about the claims of Islam

```markdown
Introduction: what Muslims believe on this point, and why it matters within Islam. One paragraph.

## What Islam teaches
The claim, from the Quran and, where relevant, the Hadith and classical tafsir, in typed blocks.
Wherever possible, show it in Muslim scholars' own words.

## The problem
The evidence that creates the difficulty: textual, historical, logical or scientific. Build it
in steps, with sources.

## How Muslims respond
The strongest responses, stated fairly and with sources, each followed by an evaluation.

## Conclusion

## In conversation
How to raise this respectfully: the question to ask (it may repeat `question`), one or two
follow-up questions, and what to avoid.
```

## `evidence`: the positive case

```markdown
Introduction: what this evidence is and what question it bears on.

## <Item or theme>               one section per artefact, manuscript or line of evidence:
                                 what it is, date, where it is now, what it shows, source.
## What this shows
## Limitations
What the evidence does not show, and where scholars disagree. This is what makes a case credible.

## Conclusion
```

List-style evidence pages (e.g. "New Testament manuscripts") may use a table:
`| Item | Date | Contents / significance | Source |`.

## `reference`

**People** (`library/people/*`): the frontmatter also has `lived: 70–155 AD`.

```markdown
One-paragraph introduction: who they were, where and when.

## Significance
Why this person matters for the arguments on this site.

## Key works
- *Title* (date): one line [@key]

## Referenced on this site
Bullet list of links to the articles that cite this person.
```

**Key verses** (`toolkit/key-verses/*`): grouped under `##` topic headings. Each line is
`- **Reference** – what it shows`. No commentary longer than a line.

## `guide`

Free form, but short. Use headings in sentence case and link generously.
