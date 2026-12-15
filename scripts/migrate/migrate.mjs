#!/usr/bin/env node
// Converts the Obsidian vault into Starlight content.
//
//   npm run migrate                              # vault at ../../Muslims and Christians
//   npm run migrate -- --vault "/path/to/vault"
//   npm run migrate -- --force                   # also overwrite pages already edited
//
// Read-only on the vault. Writes:
//   src/content/docs/en/…        one page per mapped note (see mapping.yaml)
//   src/content/docs/en/library/people/…
//   src/assets/images/…          images that pages actually embed
//   src/data/bibliography.yaml   from Sources.md
//   scripts/migrate/report.md    what needs a human look
//
// Safe to re-run: a page whose frontmatter no longer says `status: migrated`
// has been edited by hand and is skipped unless --force is given.
// Formatting changes only: the wording of the notes is not changed.

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import GithubSlugger from 'github-slugger';
import { parse as parseYaml, stringify as toYaml } from 'yaml';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const argValue = (flag) => {
	const i = args.indexOf(flag);
	return i >= 0 ? args[i + 1] : undefined;
};
const VAULT = resolve(argValue('--vault') ?? join(ROOT, '../../Muslims and Christians'));
const FORCE = args.includes('--force');
const LOCALE = 'en';
const DOCS = join(ROOT, 'src/content/docs', LOCALE);
const ASSETS_OUT = join(ROOT, 'src/assets/images');
const BIB_OUT = join(ROOT, 'src/data/bibliography.yaml');

if (!existsSync(VAULT)) {
	console.error(`Vault not found: ${VAULT}\nPass --vault "<path>".`);
	process.exit(1);
}

const report = {
	unmapped: [],
	unresolvedLinks: [],
	unknownCitations: [],
	skipped: [],
	terms: [],
	quoteKinds: {},
	legacySources: 0,
	images: [],
	unusedImages: [],
	written: 0,
};

// ───────────────────────────── utilities ─────────────────────────────

const slugify = (s) =>
	s
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[ʿʾ'’‘]/g, '')
		.replace(/ı/g, 'i')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

function walk(dir, out = []) {
	for (const name of readdirSync(dir)) {
		if (name.startsWith('.')) continue;
		const p = join(dir, name);
		if (statSync(p).isDirectory()) walk(p, out);
		else out.push(p);
	}
	return out;
}

const vaultFiles = walk(VAULT);
const notes = vaultFiles.filter((f) => f.endsWith('.md')).map((f) => relative(VAULT, f));
const assetFiles = vaultFiles.filter((f) => /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(f));

// ───────────────────────────── page index ─────────────────────────────

/** @type {Map<string, {src: string, dir: string, slug: string, title: string, kind: string, order: number, draft: boolean, lived?: string, label?: string}>} */
const pages = new Map();
const mapping = parseYaml(readFileSync(join(ROOT, 'scripts/migrate/mapping.yaml'), 'utf8'));
for (const [dir, group] of Object.entries(mapping)) {
	group.pages.forEach((row, i) => {
		const [src, slug, title, flag] = row;
		if (row.length > 4 || (flag !== undefined && flag !== 'draft')) {
			throw new Error(`mapping.yaml: bad row under "${dir}": ${JSON.stringify(row)}\nQuote titles that contain a comma.`);
		}
		pages.set(src, { src, dir, slug, title, kind: group.kind, order: i + 1, draft: flag === 'draft' });
	});
}

// People: "References to authors/Papias of Hierapolis (60 - 130AD).md"
for (const src of notes.filter((n) => n.startsWith('References to authors/'))) {
	const m = basename(src, '.md').match(/^(.*?)\s*\((\d+)\s*(BC|AD)?\s*-\s*(\d+)\s*(BC|AD)\)$/);
	const name = m ? m[1] : basename(src, '.md');
	const born = m ? (m[3] === 'BC' ? -Number(m[2]) : Number(m[2])) : 9999;
	const lived = m ? `${m[2]}${m[3] === 'BC' ? ' BC' : ''}–${m[4]} ${m[5]}` : undefined;
	pages.set(src, {
		src,
		dir: 'library/people',
		slug: slugify(name),
		title: name,
		label: lived ? `${name} (${lived.replace(/ AD$/, '')})` : name,
		lived,
		kind: 'reference',
		order: born,
		draft: false,
	});
}

const urlOf = (page) => `/${LOCALE}/${page.dir}/${page.slug}/`;
const byPath = new Map(); // "Islam/Historical objections/Mecca" → page
const byName = new Map(); // "Mecca" → [pages]
for (const page of pages.values()) {
	const noExt = page.src.replace(/\.md$/, '');
	byPath.set(noExt.toLowerCase(), page);
	const name = basename(noExt).toLowerCase();
	byName.set(name, [...(byName.get(name) ?? []), page]);
}

function resolvePage(target) {
	const t = target.trim().replace(/\.md$/, '').toLowerCase();
	if (byPath.has(t)) return byPath.get(t);
	const hits = byName.get(basename(t));
	return hits?.length === 1 ? hits[0] : undefined;
}

// ───────────────────────────── bibliography ─────────────────────────────

const COLLECTIONS = {
	bukhari: { pattern: /Sahih al-Bukhari/i, title: 'Sahih al-Bukhari', url: 'https://sunnah.com/bukhari', site: 'bukhari' },
	muslim: { pattern: /Sahih Muslim/i, title: 'Sahih Muslim', url: 'https://sunnah.com/muslim', site: 'muslim' },
	abudawud: { pattern: /Sunan Abi Dawud/i, title: 'Sunan Abi Dawud', url: 'https://sunnah.com/abudawud', site: 'abudawud' },
	nasai: { pattern: /Sunan an-Nasa'?i/i, title: 'Sunan an-Nasa’i', url: 'https://sunnah.com/nasai', site: 'nasai' },
	tirmidhi: { pattern: /Jami[ʿ']? at-Tirmidhi/i, title: 'Jami‘ at-Tirmidhi', url: 'https://sunnah.com/tirmidhi', site: 'tirmidhi' },
	ibnmajah: { pattern: /Sunan Ibn Majah/i, title: 'Sunan Ibn Majah', url: 'https://sunnah.com/ibnmajah', site: 'ibnmajah' },
	adab: { pattern: /Al-Adab Al-Mufrad/i, title: 'Al-Adab al-Mufrad', url: 'https://sunnah.com/adab', site: 'adab' },
	riyadussalihin: { pattern: /Riyad as-Salihin/i, title: 'Riyad as-Salihin', url: 'https://sunnah.com/riyadussalihin', site: 'riyadussalihin' },
};
for (const c of Object.values(COLLECTIONS)) c.urlTemplate = `https://sunnah.com/${c.site}:{locator}`;

const TAFSIRS = {
	'ibn-kathir': { pattern: /^Ibn Kathir\b/i, title: 'Tafsir Ibn Kathir', urlTemplate: 'https://quran.com/{locator}/tafsirs/en-tafisr-ibn-kathir' },
	baghawi: { pattern: /^Al-Baghaw/i, title: 'Tafsir al-Baghawi', urlTemplate: 'https://quran.com/{locator}/tafsirs/ar-tafsir-al-baghawi' },
	'qurtubi-tafsir': { pattern: /^Al-Qurtubi\./i, title: 'Tafsir al-Qurtubi', urlTemplate: 'https://quran.com/{locator}/tafsirs/ar-tafseer-al-qurtubi' },
	'tanwir-al-miqbas': {
		pattern: /^Ibn Abbas\b/i,
		title: 'Tanwir al-Miqbas min Tafsir Ibn ‘Abbas',
		shortTitle: 'Tanwir al-Miqbas',
		urlTemplate: 'https://quran.com/{locator}/tafsirs/arabic-tanweer-tafseer',
	},
};

const firstUrl = (s) => s.match(/https?:\/\/[^\s)\]]+/)?.[0]?.replace(/[.,]$/, '');

function parseLegacy(text) {
	const out = { type: 'legacy' };
	const url = firstUrl(text);
	let rest = text
		.replace(/\[(https?:[^\]]+)\]\((https?:[^)]+)\)/g, '$2')
		.replace(/Retrieved (?:[A-Z][a-z]+ \d{1,2}, \d{4}, )?from\s*/g, '')
		.replace(/https?:\/\/[^\s)\]]+/g, '')
		.trim();
	const m = rest.match(/^(?<author>.+?)\s*(?:\[(?<orig>[^\]]+)\]\.?\s*)?\((?<date>[^)]*)\)\.?\s*(?<rest>.*)$/s);
	if (!m) return { ...out, text: rest, ...(url && { url }) };
	// Drop a trailing comma or period, but keep the period of an initial ("Gathercole, S. J.").
	out.author = m.groups.author.trim().replace(/,$/, '').replace(/(?<!\b[A-Z])\.$/, '').trim();
	const date = m.groups.date.trim();
	out.year = date;
	if (m.groups.orig) out.original = m.groups.orig;
	rest = m.groups.rest.trim();
	const em = rest.match(/(?:_|\*)(.+?)(?:_|\*)/);
	if (em) {
		out.title = em[1].trim();
		rest = rest.replace(em[0], '');
	} else {
		const t = rest.match(/^(.+?)(?:\.\s|\s\(|$)/);
		out.title = t[1].trim();
		rest = rest.slice(t[1].length);
	}
	const details = rest.replace(/^[\s.,]+|[\s.,]+$/g, '').replace(/\s{2,}/g, ' ');
	if (details) out.details = details;
	if (url) out.url = url;
	return out;
}

/** id (^abc123) → { key, locator } */
const citationIds = new Map();
const bibliography = {};

function addEntry(baseKey, entry) {
	let key = baseKey;
	for (let i = 2; bibliography[key] && JSON.stringify(bibliography[key]) !== JSON.stringify(entry); i++) key = `${baseKey}-${i}`;
	bibliography[key] = entry;
	return key;
}

function buildBibliography() {
	const sourcesPath = join(VAULT, 'Sources.md');
	if (!existsSync(sourcesPath)) return;
	const blocks = readFileSync(sourcesPath, 'utf8').replace(/\u200b/g, '').split(/\n\s*\n/);
	for (const block of blocks) {
		const text = block.replace(/\s*\n\s*/g, ' ').trim();
		const idMatch = text.match(/\s\^([a-z0-9]+)$/);
		if (!idMatch) continue;
		const id = idMatch[1];
		const body = text.slice(0, idMatch.index).trim();
		const url = firstUrl(body);

		const hadith = body.match(/Hadith\s+(\w+)/);
		const coll = hadith && Object.entries(COLLECTIONS).find(([, c]) => c.pattern.test(body));
		if (coll) {
			const [key, c] = coll;
			const locator = hadith[1];
			if (!url || url === c.urlTemplate.replace('{locator}', locator)) {
				bibliography[key] ??= { type: 'collection', title: c.title, url: c.url, urlTemplate: c.urlTemplate, locatorLabel: 'no.' };
				citationIds.set(id, { key, locator });
				continue;
			}
		}
		const verse = body.match(/Tafsir of Surah (\d+:\d+)/);
		const tafsir = verse && Object.entries(TAFSIRS).find(([, t]) => t.pattern.test(body));
		if (tafsir) {
			const [key, t] = tafsir;
			const locator = verse[1];
			if (!url || url === t.urlTemplate.replace('{locator}', locator)) {
				const { pattern, ...fields } = t;
				bibliography[key] ??= { type: 'collection', ...fields, locatorLabel: 'on Surah' };
				citationIds.set(id, { key, locator });
				continue;
			}
		}

		const entry = { ...parseLegacy(body), review: true, apa: body };
		const family = (entry.author ?? entry.text ?? 'source').split(/[,.]/)[0];
		const yr = /\d{3,4}/.exec(entry.year ?? '')?.[0] ?? 'nd';
		const key = addEntry(`${slugify(family)}-${yr}`, entry);
		citationIds.set(id, { key });
		report.legacySources++;
	}
	// Keep entries already restructured by hand (no `review` flag) and entries added by hand.
	if (existsSync(BIB_OUT)) {
		const existing = parseYaml(readFileSync(BIB_OUT, 'utf8')) ?? {};
		for (const [key, entry] of Object.entries(existing)) {
			if (!entry?.review) bibliography[key] = entry;
		}
	}
	const sorted = Object.fromEntries(Object.entries(bibliography).sort(([a], [b]) => a.localeCompare(b)));
	mkdirSync(dirname(BIB_OUT), { recursive: true });
	writeFileSync(
		BIB_OUT,
		`# Bibliography – the single source of truth for citations.
# Cite in a page with [@key] or [@key, locator], e.g. [@bukhari, 4] or [@ehrman-2005, 89].
# Entry types and fields are documented in .claude/skills/write-article/references/citations.md.
#
# Entries marked \`review: true\` were converted automatically from the old Sources.md
# (APA-like text kept in \`apa\`). Restructure them into a proper type, then remove
# \`review\` and \`apa\`.

${toYaml(sorted, { lineWidth: 0 })}`,
	);
}

// ───────────────────────────── conversion ─────────────────────────────

const BIBLE_BOOKS =
	'Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Song of (?:Songs|Solomon)|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation';
const IS_BIBLE = new RegExp(`^(?:[1-3]\\s?)?(?:${BIBLE_BOOKS})\\s+\\d`, 'i');
const IS_QURAN = /^(?:Surah|Sura|Qur'?an\b|Q\s?\d)/i;
const IS_HADITH = /sahih|sunan|jami[ʿ']?\s|hadith|bukhari|muwatta|musnad|riyad|mishkat/i;
const IS_TAFSIR = /tafs[iī]r|tafseer|jalalayn|ibn kath[iī]r|qurtub|baghaw|r[aā]z[iī]\b|muq[aā]til|ibn ʿ?abb[aā]s|j[aā]miʿ al-bay[aā]n|asb[aā]b al-nuz[uū]l/i;

function quoteKind(title) {
	const t = title.trim();
	if (!t) return 'source';
	if (IS_HADITH.test(t)) return 'hadith';
	if (IS_TAFSIR.test(t)) return 'tafsir';
	if (IS_BIBLE.test(t)) return 'bible';
	if (IS_QURAN.test(t)) return 'quran';
	return 'source';
}

const ASIDES = { note: 'note', conclusion: 'note', question: 'note', 'quick answer': 'tip', tip: 'tip', warning: 'caution', caution: 'caution', danger: 'danger', important: 'note', info: 'note', summary: 'note', example: 'note' };

/** Convert Obsidian callouts in `lines` to directives. Returns { lines, depth }. */
function convertCallouts(lines, ctx) {
	const out = [];
	let maxDepth = 0;
	for (let i = 0; i < lines.length; i++) {
		const m = lines[i].match(/^(\s*)>\s?\[!([^\]]+)\]([+-]?)\s*(.*)$/);
		if (!m) {
			out.push(lines[i]);
			continue;
		}
		const [, indent, rawType, fold, rawTitle] = m;
		let body = [];
		while (i + 1 < lines.length && lines[i + 1].startsWith(`${indent}>`)) {
			i++;
			body.push(lines[i].slice(indent.length + 1).replace(/^ /, ''));
		}
		// Obsidian quirk: "> [!Note]\n> [!cite]+ …" (a callout typed inside another).
		if (/^\[![^\]]+\]/.test(body[0] ?? '')) body = body.map((l) => `> ${l}`);
		const inner = convertCallouts(body, ctx);
		const depth = inner.depth + 1;
		maxDepth = Math.max(maxDepth, depth);
		const fence = ':'.repeat(2 + depth);

		const type = rawType.trim();
		const lower = type.toLowerCase();
		let title = rawTitle.trim();
		let attrs = '';
		let name;
		if (lower === 'quote' || lower === 'cite') {
			// "[](url)" → the caption links out; "[text](url)" → text, links out.
			let href;
			title = title
				.replace(/\[\]\(\s*(https?:[^)\s]+)\s*\)/g, (_, u) => ((href ??= u), ''))
				.replace(/^\[([^\]]+)\]\(\s*(https?:[^)\s]+)\s*\)$/, (_, t, u) => ((href ??= u), t))
				.trim();
			title = convertInline(title, ctx);
			name = quoteKind(title);
			report.quoteKinds[name] = (report.quoteKinds[name] ?? 0) + 1;
			const a = [];
			if (href) a.push(`href="${href}"`);
			if (fold === '-') a.push('collapsed');
			attrs = a.length ? `{${a.join(' ')}}` : '';
		} else if (ASIDES[lower] || /^possibility \d+$/.test(lower)) {
			name = ASIDES[lower] ?? 'note';
			title = convertInline(title || (lower === 'note' ? '' : type), ctx);
		} else {
			// Custom callout types were used as glossary notes: "[!¹Muhaymin (مُهَيْمِن)]-"
			name = 'term';
			title = convertInline(`${type} ${title}`.trim(), ctx);
			report.terms.push(`${ctx.page.src}: ${title}`);
		}
		const label = title ? `[${title}]` : '';
		// Blank lines around the block so it never merges with a table or paragraph.
		if (out.length && out.at(-1).trim()) out.push('');
		out.push(`${indent}${fence}${name}${label}${attrs}`);
		out.push(...inner.lines.map((l) => (l ? indent + l : l)));
		out.push(`${indent}${fence}`);
		if (i + 1 < lines.length && lines[i + 1].trim()) out.push('');
	}
	return { lines: out, depth: maxDepth };
}

function copyImage(file, ctx) {
	const src = assetFiles.find((f) => basename(f).toLowerCase() === file.toLowerCase());
	if (!src) {
		report.unresolvedLinks.push(`${ctx.page.src}: image "${file}" not found`);
		return null;
	}
	const ext = extname(src).toLowerCase();
	const name = `${slugify(basename(src, extname(src)))}${ext}`;
	mkdirSync(ASSETS_OUT, { recursive: true });
	copyFileSync(src, join(ASSETS_OUT, name));
	report.images.push(basename(src));
	return relative(dirname(ctx.outFile), join(ASSETS_OUT, name)).replaceAll('\\', '/');
}

function convertInline(text, ctx) {
	return (
		text
			// Images: ![[file.png|520]]
			.replace(/!\[\[([^\]|]+?)(?:\\?\|[^\]]*)?\]\]/g, (_, file) => {
				const rel = copyImage(file.trim(), ctx);
				const alt = basename(file, extname(file)).replace(/[-_]/g, ' ');
				return rel ? `![${alt}](${rel})` : `*[image: ${file}]*`;
			})
			// Links: [[target#anchor|alias]] (pipes may be escaped inside tables)
			.replace(/\[\[([^\]|#]*)(?:#([^\]|]*))?(?:\\?\|([^\]]*))?\]\]/g, (raw, target, anchor, alias) => {
				target = target.trim();
				if (/^sources$/i.test(target)) {
					if (anchor?.startsWith('^')) {
						const c = citationIds.get(anchor.slice(1));
						if (c) return `[@${c.key}${c.locator ? `, ${c.locator}` : ''}]`;
						report.unknownCitations.push(`${ctx.page.src}: ${raw}`);
						return alias ?? '';
					}
					return `[${alias ?? 'Bibliography'}](/${LOCALE}/library/bibliography/)`;
				}
				const page = target ? resolvePage(target) : ctx.page;
				const text = (alias ?? (target ? page?.title ?? target : anchor ?? '')).trim();
				if (!page) {
					report.unresolvedLinks.push(`${ctx.page.src}: ${raw}`);
					return text;
				}
				const hash = anchor && !anchor.startsWith('^') ? `#${new GithubSlugger().slug(anchor.trim())}` : '';
				const url = page === ctx.page && hash ? hash : `${urlOf(page)}${hash}`;
				return `[${text}](${url})`;
			})
			// Empty-text links "[](url)" were shown as icons in Obsidian.
			.replace(/\s?\[\]\(\s*(https?:[^)\s]+)\s*\)/g, ' ([source]($1))')
			// $x$ was used for italics, not maths.
			.replace(/\$([^$\s][^$\n]*?)\$/g, '_$1_')
	);
}

function convertPage(page) {
	const outFile = join(DOCS, page.dir, `${page.slug}.md`);
	const ctx = { page, outFile };

	if (existsSync(outFile) && !FORCE) {
		const current = readFileSync(outFile, 'utf8');
		if (!/^status:\s*migrated\s*$/m.test(current)) {
			report.skipped.push(`${page.src} → already edited (status ≠ migrated)`);
			return;
		}
	}

	let text = readFileSync(join(VAULT, page.src), 'utf8').replace(/\r\n/g, '\n').replace(/\u200b/g, '');
	// Obsidian properties block, if any.
	text = text.replace(/^---\n[\s\S]*?\n---\n/, '');

	// The opening "**Q: …**" line becomes the page's `question`.
	let question;
	text = text.replace(/^\s*\*\*Q:\s*(.+?)\s*\*\*\s*$/m, (line, q) => {
		if (question) return line;
		question = q.trim();
		return '';
	});

	const { lines } = convertCallouts(text.split('\n'), ctx);
	// Directive lines were converted while building them; convert everything else.
	let body = lines.map((l) => (/^\s*:::/.test(l) ? l : convertInline(l, ctx))).join('\n');
	body = body.replace(/\n{3,}/g, '\n\n').trim() + '\n';

	const fm = {
		title: page.title,
		...(question && { question }),
		kind: page.kind,
		status: 'migrated',
		...(page.lived && { lived: page.lived }),
		sidebar: { order: page.order, ...(page.label && { label: page.label }) },
		...(page.draft && { draft: true }),
		source: page.src,
	};
	mkdirSync(dirname(outFile), { recursive: true });
	writeFileSync(outFile, `---\n${toYaml(fm, { lineWidth: 0 })}---\n\n${body}`);
	report.written++;
}

// ───────────────────────────── run ─────────────────────────────

buildBibliography();
for (const src of notes) {
	if (src === 'Sources.md') continue;
	const page = pages.get(src);
	if (!page) {
		report.unmapped.push(src);
		continue;
	}
	convertPage(page);
}
for (const src of pages.keys()) if (!notes.includes(src)) report.unmapped.push(`(in mapping, missing in vault) ${src}`);
report.unusedImages = assetFiles.map((f) => basename(f)).filter((f) => !report.images.includes(f));

const section = (title, items) => `## ${title} (${items.length})\n\n${items.length ? items.map((i) => `- ${i}`).join('\n') : '_None._'}\n`;
writeFileSync(
	join(ROOT, 'scripts/migrate/report.md'),
	`# Migration report

Vault: \`${VAULT}\`
Pages written: ${report.written} · Bibliography entries: ${Object.keys(bibliography).length} (${report.legacySources} need restructuring, marked \`review: true\`)

Quote blocks by type: ${Object.entries(report.quoteKinds)
		.map(([k, v]) => `${k} ${v}`)
		.join(' · ')}

${section('Notes not in mapping.yaml (not migrated)', report.unmapped)}
${section('Unresolved links', report.unresolvedLinks)}
${section('Citations to unknown Sources ids', report.unknownCitations)}
${section('Glossary notes (callouts with custom types → :::term)', report.terms)}
${section('Images in the vault that no page embeds (not copied)', report.unusedImages)}
${section('Skipped (already edited by hand)', report.skipped)}`,
);

console.log(
	`Migrated ${report.written} pages, ${Object.keys(bibliography).length} bibliography entries.\n` +
		`Unmapped: ${report.unmapped.length} · Unresolved links: ${report.unresolvedLinks.length} · Unknown citations: ${report.unknownCitations.length} · Skipped: ${report.skipped.length}\n` +
		`See scripts/migrate/report.md`,
);
