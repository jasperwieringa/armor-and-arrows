// Typed source quotations and glossary terms, written as container directives:
//
//   :::bible[John 1:1]                         Bible passage
//   :::quran[Surah 4:157]{href="https://…"}    Quran passage, reference links out
//   :::hadith[Sahih al-Bukhari 4]{cite="bukhari, 4"}
//   :::tafsir[Ibn Kathir on Surah 5:47]{collapsed}
//   :::source[Tacitus, Annals 15.44]           any other primary or secondary source
//   :::term[Muhaymin (مُهَيْمِن)]               collapsible glossary note
//
// Attributes:
//   href       – makes the reference in the caption a link
//   cite       – a bibliography key (optionally ", locator"); adds a Chicago footnote
//   collapsed  – render folded (<details>), for long passages
//
// Rendered with the same markup as Starlight's asides (:::note), so they look and read alike:
//   <figure class="starlight-aside quote quote--bible">
//     <figcaption class="starlight-aside__title"><svg …/> Bible · John 1:1</figcaption>
//     <blockquote class="starlight-aside__content">…</blockquote>
//   </figure>
// Collapsed quotes use <details>/<summary> instead of <figure>/<figcaption>.

import { visit } from 'unist-util-visit';
import { localeOf } from './locale.mjs';

export const QUOTE_KINDS = ['bible', 'quran', 'hadith', 'tafsir', 'source'];

const KIND_LABELS = {
	en: { bible: 'Bible', quran: 'Quran', hadith: 'Hadith', tafsir: 'Tafsir', source: 'Source' },
	nl: { bible: 'Bijbel', quran: 'Koran', hadith: 'Hadith', tafsir: 'Tafsir', source: 'Bron' },
};

// Icon paths copied from Starlight's built-in icons (open-book, comment, notes, document).
const ICONS = {
	bible: 'M21.17 2.06A13.1 13.1 0 0 0 19 1.87a12.94 12.94 0 0 0-7 2.05 12.94 12.94 0 0 0-7-2 13.1 13.1 0 0 0-2.17.19 1 1 0 0 0-.83 1v12a1 1 0 0 0 1.17 1 10.9 10.9 0 0 1 8.25 1.91l.12.07h.11a.91.91 0 0 0 .7 0h.11l.12-.07A10.899 10.899 0 0 1 20.83 16 1 1 0 0 0 22 15V3a1 1 0 0 0-.83-.94ZM11 15.35a12.87 12.87 0 0 0-6-1.48H4v-10c.333-.02.667-.02 1 0a10.86 10.86 0 0 1 6 1.8v9.68Zm9-1.44h-1a12.87 12.87 0 0 0-6 1.48V5.67a10.86 10.86 0 0 1 6-1.8c.333-.02.667-.02 1 0v10.04Zm1.17 4.15a13.098 13.098 0 0 0-2.17-.19 12.94 12.94 0 0 0-7 2.05 12.94 12.94 0 0 0-7-2.05c-.727.003-1.453.066-2.17.19A1 1 0 0 0 2 19.21a1 1 0 0 0 1.17.79 10.9 10.9 0 0 1 8.25 1.91 1 1 0 0 0 1.16 0A10.9 10.9 0 0 1 20.83 20a1 1 0 0 0 1.17-.79 1 1 0 0 0-.83-1.15Z',
	hadith: 'M12 2A10 10 0 0 0 2 12a9.9 9.9 0 0 0 2.3 6.3l-2 2a1 1 0 0 0-.3 1.1 1 1 0 0 0 1 .6h9a10 10 0 0 0 0-20m0 18H5.4l1-1a1 1 0 0 0 0-1.3A8 8 0 1 1 12 20',
	tafsir: 'M16 14H8a1 1 0 0 0 0 2h8a1 1 0 0 0 0-2m0-4h-6a1 1 0 0 0 0 2h6a1 1 0 0 0 0-2m4-6h-3V3a1 1 0 0 0-2 0v1h-2V3a1 1 0 0 0-2 0v1H9V3a1 1 0 0 0-2 0v1H4a1 1 0 0 0-1 1v14a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3V5a1 1 0 0 0-1-1m-1 15a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6h2v1a1 1 0 0 0 2 0V6h2v1a1 1 0 0 0 2 0V6h2v1a1 1 0 0 0 2 0V6h2Z',
	source: 'M9 10h1a1 1 0 1 0 0-2H9a1 1 0 0 0 0 2Zm0 2a1 1 0 0 0 0 2h6a1 1 0 0 0 0-2H9Zm11-3.06a1.3 1.3 0 0 0-.06-.27v-.09c-.05-.1-.11-.2-.19-.28l-6-6a1.07 1.07 0 0 0-.28-.19h-.09a.88.88 0 0 0-.33-.11H7a3 3 0 0 0-3 3v14a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V8.94Zm-6-3.53L16.59 8H15a1 1 0 0 1-1-1V5.41ZM18 19a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5v3a3 3 0 0 0 3 3h3v9Zm-3-3H9a1 1 0 0 0 0 2h6a1 1 0 0 0 0-2Z',
};
ICONS.quran = ICONS.bible;

const icon = (name) => ({
	type: 'aaElement',
	data: {
		hName: 'svg',
		hProperties: { viewBox: '0 0 24 24', width: 16, height: 16, fill: 'currentColor', className: ['starlight-aside__icon'], ariaHidden: 'true' },
		hChildren: [{ type: 'element', tagName: 'path', properties: { d: ICONS[name] }, children: [] }],
	},
	children: [],
});

const el = (hName, className, children, type = 'aaElement', extra = {}) => ({
	type,
	data: { hName, hProperties: { className, ...extra } },
	children,
});

export default function remarkSources() {
	return (tree, file) => {
		const locale = localeOf(file);
		visit(tree, 'containerDirective', (node) => {
			const name = node.name;
			if (!QUOTE_KINDS.includes(name) && name !== 'term') return;

			const attrs = node.attributes ?? {};
			const collapsed = 'collapsed' in attrs;
			const children = [...node.children];
			const label = children[0]?.data?.directiveLabel ? children.shift() : null;
			const labelChildren = label?.children ?? [];

			if (name === 'term') {
				node.data = { hName: 'details', hProperties: { className: ['term'] } };
				node.children = [
					el('summary', ['term__label'], labelChildren),
					el('div', ['term__body'], children),
				];
				return;
			}

			const kind = (KIND_LABELS[locale] ?? KIND_LABELS.en)[name];
			const caption = [icon(name), el('span', ['quote__kind'], [{ type: 'text', value: kind }])];
			if (labelChildren.length) {
				caption.push(
					attrs.href
						? { type: 'link', url: attrs.href, data: { hProperties: { className: ['quote__ref'] } }, children: labelChildren }
						: el('span', ['quote__ref'], labelChildren),
				);
			}
			// A `cite` attribute becomes an ordinary citation, handled by remark-citations.
			if (attrs.cite) caption.push({ type: 'text', value: ` [@${attrs.cite}]` });

			node.data = {
				hName: collapsed ? 'details' : 'figure',
				hProperties: { className: ['starlight-aside', 'quote', `quote--${name}`] },
			};
			node.children = [
				el(collapsed ? 'summary' : 'figcaption', ['starlight-aside__title', 'quote__caption'], caption),
				el('blockquote', ['starlight-aside__content', 'quote__body'], children),
			];
		});
	};
}
