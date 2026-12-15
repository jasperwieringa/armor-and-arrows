// Citations: write [@key] or [@key, locator] anywhere in a page.
//
//   …as Gathercole argues.[@gathercole-2018, 450]
//   …the hadith reads[@bukhari, 4]
//
// Each citation becomes a numbered footnote in Chicago style: a full note the
// first time a source is cited on the page, a short note after that.
// Keys come from src/data/bibliography.yaml. Unknown keys are left in the text
// and reported in the terminal, so they're easy to spot.

import { visit, SKIP } from 'unist-util-visit';
import { fullNote, loadBibliography, segmentsToMdast, shortNote } from '../lib/bibliography.mjs';

const CITATION = /\[@([a-z0-9][\w-]*)(?:,\s*([^\]]+))?\]/gi;

export default function remarkCitations() {
	return (tree, file) => {
		const bib = loadBibliography();
		const seen = new Set();
		const definitions = [];
		let n = 0;

		visit(tree, 'text', (node, index, parent) => {
			if (!parent || index === undefined || !node.value.includes('[@')) return;
			const out = [];
			let last = 0;
			for (const match of node.value.matchAll(CITATION)) {
				const [raw, key, locator] = match;
				const entry = bib[key];
				if (!entry) {
					console.warn(`[citations] Unknown source "${key}" in ${file.history?.[0] ?? 'unknown file'}`);
					continue;
				}
				if (match.index > last) out.push({ type: 'text', value: node.value.slice(last, match.index).replace(/\s+$/, '') });
				const id = `cite-${++n}`;
				const segs = seen.has(key) ? shortNote(entry, locator?.trim()) : fullNote(entry, locator?.trim());
				seen.add(key);
				out.push({ type: 'footnoteReference', identifier: id, label: id });
				definitions.push({
					type: 'footnoteDefinition',
					identifier: id,
					label: id,
					children: [{ type: 'paragraph', children: segmentsToMdast(segs) }],
				});
				last = match.index + raw.length;
			}
			if (!out.length) return;
			if (last < node.value.length) out.push({ type: 'text', value: node.value.slice(last) });
			parent.children.splice(index, 1, ...out);
			return [SKIP, index + out.length];
		});

		tree.children.push(...definitions);
	};
}
