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
// Rendered as <figure class="quote quote--bible"> with a <figcaption> and a <blockquote>.

import { visit } from 'unist-util-visit';
import { localeOf } from './locale.mjs';

export const QUOTE_KINDS = ['bible', 'quran', 'hadith', 'tafsir', 'source'];

const KIND_LABELS = {
	en: { bible: 'Bible', quran: 'Quran', hadith: 'Hadith', tafsir: 'Tafsir', source: 'Source' },
	nl: { bible: 'Bijbel', quran: 'Koran', hadith: 'Hadith', tafsir: 'Tafsir', source: 'Bron' },
};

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
			const ref = attrs.href
				? { type: 'link', url: attrs.href, children: labelChildren }
				: el('span', ['quote__ref'], labelChildren);
			const caption = [el('span', ['quote__kind'], [{ type: 'text', value: kind }])];
			if (labelChildren.length) caption.push(ref);
			// A `cite` attribute becomes an ordinary citation, handled by remark-citations.
			if (attrs.cite) caption.push({ type: 'text', value: ` [@${attrs.cite}]` });

			node.data = {
				hName: collapsed ? 'details' : 'figure',
				hProperties: { className: ['quote', `quote--${name}`] },
			};
			node.children = [
				el(collapsed ? 'summary' : 'figcaption', ['quote__caption'], caption),
				el('blockquote', ['quote__body'], children),
			];
		});
	};
}
