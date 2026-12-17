# Quotations, citations and the bibliography

## Which reference goes where

| Source | How it is referenced | Footnote? | In the bibliography? |
|---|---|---|---|
| Bible | Caption of a `:::bible` block, or inline "(John 1:1)" | No | No |
| Quran | Caption of a `:::quran` block, or inline "(Surah 4:157)" | No | No |
| Hadith | Caption "Sahih al-Bukhari 4" plus `cite="bukhari, 4"` | Yes (links to sunnah.com) | Yes, the collection |
| Tafsir | Caption "Ibn Kathir on Surah 3:78" plus `cite="ibn-kathir, 3:78"` | Yes | Yes |
| Everything else (books, articles, Church Fathers, historians, websites) | `[@key, locator]` after the claim, or `cite` on its quotation | Yes | Yes |

This follows Chicago practice: well-known scriptures are cited by reference in the text; everything else gets a note.

## Typed quotation blocks

```markdown
:::bible[John 1:1]
In the beginning was the Word, and the Word was with God, and the Word was God.
:::

:::quran[Surah 4:157]{href="https://quran.com/4/157"}
And [for] their saying, "Indeed, we have killed the Messiah, Jesus, the son of Mary…"
:::

:::hadith[Sahih al-Bukhari 4]{cite="bukhari, 4"}
…
:::

:::tafsir[Ibn Kathir on Surah 5:47]{cite="ibn-kathir, 5:47" collapsed}
…
:::

:::source[Tacitus, Annals 15.44]{cite="tacitus-annals, 15.44"}
…
:::

:::term[Muhaymin (مُهَيْمِن)]
"Guardian" or "witness over". Used in Surah 5:48 of the Quran's relation to earlier Scripture.
:::
```

- **Caption** (between the brackets): the reference only, short and standard. Add the translation if it isn't the site default, e.g. `[John 1:1 (NASB)]`. Never put a full APA or Chicago reference in a caption. That belongs in the bibliography, linked with `cite`.
- **`href`**: an optional link for the reference (e.g. to quran.com or a manuscript image). Use it for scripture; other sources link through their note.
- **`cite`**: a bibliography key, optionally followed by `, locator`. It adds a footnote to the caption.
- **`collapsed`**: folds the passage. Use it for long quotations (over about 120 words) that support the argument without being central to it.
- **`term`**: glossary notes. They appear automatically on the Glossary page. Put the transliteration first and the original script in parentheses.
- **Emphasis.** Bold inside a quotation is the author's emphasis, not the source's. When you use it, end the caption with "(emphasis added)".
- **Omissions and insertions.** Mark omissions with "…" and insertions with [square brackets]. Never join non-adjacent verses without marking the gap.
- **Hadith grading.** When the authenticity of a hadith matters to the argument, give its grading (e.g. "graded *sahih* by al-Albani") in the text with a source. Muslims will check this.
- Don't use plain `>` blockquotes. For a key statement, conclusion or aside of the author's own, use `:::note[Label]`. The label names what the note is about (e.g. `:::note[κύριος (Kyrios)]`), or `:::note[Why it matters]` when it points out the significance of what came before. Avoid "Conclusion" unless the note really closes an argument. Without a label the heading is "Note". Don't use `:::tip`: it looks the same but has a rocket icon. Quotations from sources always use a typed block.

## Citations in running text

Write `[@key]` or `[@key, locator]` straight after the claim, before the full stop:
`…the names were never disputed.[@gathercole-2018, 450]`. The locator is whatever identifies the place: page numbers (`450`, `450–52`), book.chapter.section for classical works (`3.39.15`), hadith number, or verse for tafsir.

The first citation of a source on a page becomes a full note; later ones become short notes. That happens automatically, so always use the same key for the same work.

## What may be cited

1. **Primary sources first:** the biblical text, the Quran, hadith collections, tafsir, Church Fathers, ancient historians.
2. **Peer-reviewed scholarship and academic publishers** for interpretation and historical claims.
3. **Reputable reference works** (e.g. *Encyclopaedia of Islam*).
4. **Apologists and blogs** (Christian or Muslim) only to show that an argument is made, not as authority for a fact. For facts, cite the scholarly source they rely on.
5. **Wikipedia, AI output and forums are never cited.** Use them only to find real sources.

When citing a translation, name the translator. When citing a classical work through a website, the note gives the edition or translation and the URL.

## Bibliography entries (`src/data/bibliography.yaml`)

Keys are lowercase: `family-year`, or `family-shorttitle` for undated classical works (`tacitus-annals`, `josephus-war`). Hadith and tafsir collections use one key per collection (`bukhari`, `muslim`, `ibn-kathir`), with the number or verse as the locator. Don't create one entry per hadith.

Authors are written `Family, Given`. Organisations are written as they are, e.g. `Bible Hub`. Several authors take a list.

```yaml
# Book
ehrman-2005:
  type: book
  author: Ehrman, Bart D.
  title: "Misquoting Jesus: The Story Behind Who Changed the Bible and Why"
  shortTitle: Misquoting Jesus          # optional; default = first words of the title
  place: San Francisco
  publisher: HarperSanFrancisco
  year: 2005

# Journal article
gathercole-2018:
  type: article
  author: Gathercole, Simon J.
  title: The Alleged Anonymity of the Canonical Gospels
  container: Journal of Theological Studies
  volume: 69
  issue: 2
  year: 2018
  pages: 447–76
  doi: 10.1093/jts/fly059

# Chapter in an edited book / encyclopedia article
ayoub-1986:
  type: chapter
  author: Ayoub, Mahmoud
  title: "ʿUzayr in the Qurʾān and Muslim Tradition"
  container: Studies in Islamic and Judaic Traditions
  editor: [Brinner, William M., Ricks, Stephen D.]
  place: Atlanta
  publisher: Scholars Press
  year: 1986
  pages: 3–18

# Classical / primary work (cited by book.chapter.section)
josephus-antiquities:
  type: classical
  author: Josephus
  title: Antiquities of the Jews
  translator: Whiston, William
  url: https://www.perseus.tufts.edu/hopper/text?doc=J.+AJ

# Collection cited by number or verse
bukhari:
  type: collection
  title: Sahih al-Bukhari
  url: https://sunnah.com/bukhari
  urlTemplate: https://sunnah.com/bukhari:{locator}
  locatorLabel: "no."

# Web page / video
wallace-2019:
  type: video                            # or: web
  author: Wallace, Daniel B.
  title: Were Matthew and Luke Plagiarists?
  container: YouTube
  date: June 26, 2019
  url: https://www.youtube.com/watch?v=AVG1fL2RURY
```

Optional fields: `editor`, `translator`, `edition` ("2nd"), `original` (date of the original work, e.g. "c. 923"), `accessed`.

### Migrated entries (`review: true`)

About 80 entries were converted automatically from the old `Sources.md`. They are `type: legacy`, with the original text kept in `apa`. They render acceptably, but not in proper Chicago style. When you touch one:

1. Give it its proper `type` and fields, as in the examples above, using the `apa` text. Expand initials to full names only if you know them for certain.
2. If several entries are the same work with different pages (e.g. `al-tabari-2001`, `al-tabari-2001-2`), merge them into one entry. Move the pages into the citations as locators and update every page that used the old keys. Search for them with `grep -rn "@al-tabari-2001" src/content`.
3. Delete `review` and `apa`.

Known issue to check: `petrovich-2006` and `wood-2006` describe the same article, "Amenhotep II and the Historicity of the Exodus Pharaoh" (*TMSJ* 17/1), under two different authors. One attribution is wrong. Check the article before merging.
