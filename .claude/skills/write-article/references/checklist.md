# Definition of done

A page is ready for the author's review (`status: review`) when every item holds.

## Frontmatter
- [ ] `title` is a question (or a descriptive title for evidence and reference pages), in sentence case, under 70 characters
- [ ] `description` is one sentence of at most 155 characters, saying what the page covers
- [ ] `question` is set on objection and challenge pages, and stated fairly
- [ ] `answer` is set, at most 60 words, and stands alone
- [ ] `kind` matches the section
- [ ] `related` lists 2–4 existing slugs
- [ ] `status` is `review`

## Structure
- [ ] The body follows the template for its `kind`, with the headings in the template's order
- [ ] It opens with an introduction paragraph, not a heading
- [ ] Headings are in sentence case, with no closing punctuation and no empty sections
- [ ] There is no duplicate of another page's content; it links instead

## Fairness and tone
- [ ] The opposing view is stated at its strongest, with its source text quoted and its proponents attributed
- [ ] Nothing would read as mockery to a Muslim or atheist reader. None of the words in the style guide's "Avoid" table appear
- [ ] Certainty is calibrated: "proves" and "impossible" appear only where strictly true
- [ ] Text, interpretation and conclusion can be told apart

## Sources
- [ ] Every quotation is in a typed block (`:::bible`, `:::quran`, `:::hadith`, `:::tafsir`, `:::source`) with a short, standard caption
- [ ] Every hadith, tafsir and non-scriptural quotation has a `cite`
- [ ] Every claim that isn't common knowledge has a `[@key]` citation
- [ ] No caption contains a full APA or Chicago reference
- [ ] No bare URLs appear in the body
- [ ] Every bibliography entry this page cites is structured (no `review: true`)
- [ ] Emphasis added inside quotations is marked "(emphasis added)"
- [ ] Hadith grading is given where authenticity matters
- [ ] Nothing was invented. Every gap is marked `<!-- TODO(source) -->` or `<!-- CHECK -->` and reported

## Technical
- [ ] `npm run build` passes, with no `[citations] Unknown source` warnings for this page
- [ ] Internal links use `/en/…/` paths and point to existing pages
- [ ] Images have alt text and a source caption

## Report to the author
- [ ] Structural changes
- [ ] Content removed, with the reason
- [ ] All TODO and CHECK markers
- [ ] Any change of meaning you were unsure about
