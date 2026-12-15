// Gives the footnotes section a localized heading ("Notes" / "Noten").
import { visit } from 'unist-util-visit';
import { localeOf } from './locale.mjs';

const LABELS = { en: 'Notes', nl: 'Noten' };

export default function rehypeFootnotesLabel() {
	return (tree, file) => {
		const label = LABELS[localeOf(file)] ?? LABELS.en;
		visit(tree, 'element', (node) => {
			if (node.properties?.id === 'footnote-label') {
				node.children = [{ type: 'text', value: label }];
			}
		});
	};
}
