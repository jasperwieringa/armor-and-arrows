// Bibliography: loads src/data/bibliography.yaml and formats entries in
// Chicago notes-bibliography style (17th ed., simplified).
//
// Used by the citation remark plugin (footnotes) and by the <Bibliography /> component.
// A formatted result is a list of segments: plain strings, { em } for italics,
// and { url } for links, so it can be turned into Markdown AST or HTML.

import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';

// Resolved from the project root: this module is also bundled into the build output.
export const BIBLIOGRAPHY_PATH = resolve(process.cwd(), 'src/data/bibliography.yaml');

let cache = { mtime: 0, entries: /** @type {Record<string, any>} */ ({}) };

/** Read the bibliography (cached until the file changes). */
export function loadBibliography() {
	const mtime = statSync(BIBLIOGRAPHY_PATH).mtimeMs;
	if (mtime !== cache.mtime) {
		const data = parse(readFileSync(BIBLIOGRAPHY_PATH, 'utf8')) ?? {};
		cache = { mtime, entries: data };
	}
	return cache.entries;
}

// ───────────────────────────── helpers ─────────────────────────────

const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const stripMd = (s) => String(s ?? '').replace(/[_*]/g, '').trim();

/** "Family, Given" → "Given Family"; organisations (no comma) unchanged. */
function natural(name) {
	const [family, given] = String(name).split(/,\s*/, 2);
	return given ? `${given} ${family}` : family;
}
const family = (name) => String(name).split(',')[0].trim();

function joinNames(names, { invertFirst = false } = {}) {
	const n = names.map((x, i) => (invertFirst && i === 0 ? x : natural(x)));
	if (n.length <= 1) return n.join('');
	if (n.length === 2) return `${n[0]} and ${n[1]}`;
	if (n.length === 3) return `${n[0]}, ${n[1]}, and ${n[2]}`;
	return `${n[0]} et al.`;
}

function shortTitle(entry) {
	if (entry.shortTitle) return entry.shortTitle;
	// Chicago: up to four key words, no leading article, never ending on a small word.
	const main = stripMd(entry.title).split(/[:.?]\s/)[0].replace(/^(the|a|an)\s+/i, '');
	const words = main.split(/\s+/).slice(0, 4);
	while (words.length > 1 && /^(of|the|and|in|on|to|a|an|for|from|by|with|at)$/i.test(words.at(-1))) words.pop();
	const short = words.join(' ');
	return short.charAt(0).toUpperCase() + short.slice(1);
}

const year = (e) => (e.year ?? e.date ?? 'n.d.').toString();
const roles = (e) =>
	[
		list(e.editor).length ? `ed. ${joinNames(list(e.editor))}` : '',
		list(e.translator).length ? `trans. ${joinNames(list(e.translator))}` : '',
	].filter(Boolean);

const pub = (e) => {
	const place = e.place ? `${e.place}: ` : '';
	const parts = [e.publisher ? `${place}${e.publisher}` : '', e.year ?? e.date ?? ''].filter(Boolean);
	return parts.join(', ');
};

const link = (e, locator) => {
	if (e.urlTemplate && locator) return e.urlTemplate.replace('{locator}', encodeURIComponent(locator).replace(/%3A/g, ':'));
	if (e.doi) return `https://doi.org/${e.doi}`;
	return e.url;
};

/** Merge adjacent strings so output stays tidy. */
function tidy(segs) {
	const out = [];
	for (const s of segs.flat().filter((x) => x !== '' && x != null)) {
		if (typeof s === 'string' && typeof out.at(-1) === 'string') out[out.length - 1] += s;
		else out.push(s);
	}
	return out;
}

// ───────────────────────────── formatters ─────────────────────────────

/** Full note: used the first time a source is cited on a page. */
export function fullNote(e, locator) {
	const loc = locator ? `, ${locator}` : '';
	const authors = joinNames(list(e.author));
	const a = authors ? `${authors}, ` : '';
	const url = link(e, locator);
	const tail = url ? [', ', { url }, '.'] : ['.'];
	const r = roles(e);
	switch (e.type) {
		case 'book': {
			const p = pub(e);
			return tidy([a, { em: e.title }, r.length ? `, ${r.join(', ')}` : '', e.edition ? `, ${e.edition} ed.` : '', p ? ` (${p})` : '', loc, ...tail]);
		}
		case 'article':
			return tidy([
				a,
				`“${e.title},” `,
				{ em: e.container },
				e.volume ? ` ${e.volume}` : '',
				e.issue ? `, no. ${e.issue}` : '',
				` (${year(e)})`,
				locator ? `: ${locator}` : e.pages ? `: ${e.pages}` : '',
				...tail,
			]);
		case 'chapter':
			return tidy([a, `“${e.title},” in `, { em: e.container }, r.length ? `, ${r.join(', ')}` : '', pub(e) ? ` (${pub(e)})` : '', loc, ...tail]);
		case 'web':
		case 'video':
			return tidy([a, `“${e.title},” `, e.container ? [{ em: e.container }, ', '] : '', e.type === 'video' ? 'video, ' : '', e.date ?? year(e), ...tail]);
		case 'classical':
			return tidy([a, { em: e.title }, locator ? ` ${locator}` : '', r.length ? `, ${r.join(', ')}` : '', ...tail]);
		case 'collection':
			return tidy([a, { em: e.title }, locator ? `, ${e.locatorLabel ?? 'no.'} ${locator}` : '', ...tail]);
		default: // legacy: converted from the old Sources.md, not yet structured
			return tidy([a, { em: stripMd(e.title) }, e.details ? `, ${stripMd(e.details)}` : '', e.year && e.year !== 'n.d.' ? ` (${e.year})` : '', loc, ...tail]);
	}
}

/** Short note: used for every later citation of the same source on a page. */
export function shortNote(e, locator) {
	const authors = list(e.author).map(family);
	const a = authors.length ? `${authors.length > 3 ? `${authors[0]} et al.` : authors.join(' and ')}, ` : '';
	const loc = locator ? `, ${locator}` : '';
	switch (e.type) {
		case 'article':
		case 'chapter':
		case 'web':
		case 'video':
			return tidy([a, `“${shortTitle(e)},”`, locator ? ` ${locator}` : '', '.']);
		case 'collection': {
			const url = link(e, locator);
			return tidy([{ em: e.shortTitle ?? e.title }, locator ? `, ${e.locatorLabel ?? 'no.'} ${locator}` : '', url ? [', ', { url }] : '', '.']);
		}
		case 'classical':
			return tidy([a, { em: shortTitle(e) }, locator ? ` ${locator}` : '', '.']);
		default:
			return tidy([a, { em: shortTitle(e) }, loc, '.']);
	}
}

/** Bibliography entry. */
export function bibEntry(e) {
	const authors = joinNames(list(e.author), { invertFirst: true });
	const a = authors ? `${authors.replace(/\.$/, '')}. ` : '';
	const url = e.doi ? `https://doi.org/${e.doi}` : e.urlTemplate ? undefined : e.url;
	const tail = url ? [' ', { url }, '.'] : [];
	const r = roles(e).map((x) => x.charAt(0).toUpperCase() + x.slice(1));
	switch (e.type) {
		case 'book':
			return tidy([a, { em: e.title }, '. ', r.length ? `${r.join('. ')}. ` : '', e.edition ? `${e.edition} ed. ` : '', pub(e) ? `${pub(e)}.` : '', ...tail]);
		case 'article':
			return tidy([a, `“${e.title}.” `, { em: e.container }, e.volume ? ` ${e.volume}` : '', e.issue ? `, no. ${e.issue}` : '', ` (${year(e)})`, e.pages ? `: ${e.pages}` : '', '.', ...tail]);
		case 'chapter':
			return tidy([a, `“${e.title}.” In `, { em: e.container }, r.length ? `, ${r.join(', ').toLowerCase()}` : '', e.pages ? `, ${e.pages}` : '', '. ', pub(e) ? `${pub(e)}.` : '', ...tail]);
		case 'web':
		case 'video':
			return tidy([a, `“${e.title}.” `, e.container ? [{ em: e.container }, '. '] : '', e.type === 'video' ? 'Video. ' : '', `${e.date ?? year(e)}.`, ...tail]);
		case 'classical':
			return tidy([a, { em: e.title }, '. ', r.length ? `${r.join('. ')}.` : '', ...tail]);
		case 'collection':
			return tidy([a, { em: e.title }, '.', e.url ? [' ', { url: e.url }, '.'] : '']);
		default:
			return tidy([a, { em: stripMd(e.title) }, '. ', e.details ? `${stripMd(e.details)}. ` : '', e.year && e.year !== 'n.d.' ? `${e.year}.` : '', ...tail]);
	}
}

/** Sort key for the bibliography page. */
export const sortKey = (e) => (family(list(e.author)[0] ?? stripMd(e.title)) + ' ' + stripMd(e.title)).toLowerCase().replace(/^(al-|an-|at-|ibn )/, '');

// ───────────────────────────── renderers ─────────────────────────────

const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function segmentsToHtml(segs) {
	return segs
		.map((s) =>
			typeof s === 'string'
				? escapeHtml(s)
				: s.em
					? `<em>${escapeHtml(stripMd(s.em))}</em>`
					: `<a href="${escapeHtml(s.url)}" rel="noopener">${escapeHtml(s.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>`,
		)
		.join('');
}

export function segmentsToMdast(segs) {
	return segs.map((s) =>
		typeof s === 'string'
			? { type: 'text', value: s }
			: s.em
				? { type: 'emphasis', children: [{ type: 'text', value: stripMd(s.em) }] }
				: { type: 'link', url: s.url, children: [{ type: 'text', value: s.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') }] },
	);
}
