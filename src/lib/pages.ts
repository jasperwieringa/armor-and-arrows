// Helpers for components that list pages (section overviews, quick answers, …).
import { getCollection, type CollectionEntry } from 'astro:content';

export type Doc = CollectionEntry<'docs'>;

/** Every page for a locale, falling back to English where no translation exists. */
export async function getPages(locale: string): Promise<Doc[]> {
	const all = await getCollection('docs', (e) => import.meta.env.DEV || !e.data.draft);
	const own = all.filter((e) => e.id.startsWith(`${locale}/`));
	if (locale === 'en') return own;
	const have = new Set(own.map((e) => slugOf(e)));
	return own.concat(all.filter((e) => e.id.startsWith('en/') && !have.has(slugOf(e))));
}

/** "en/answering-objections/about-god/x" → "answering-objections/about-god/x" */
export const slugOf = (e: Doc) => e.id.replace(/^[a-z]{2}\//, '');

export const hrefOf = (e: Doc, locale: string) => `/${locale}/${slugOf(e)}/`;

export const byOrder = (a: Doc, b: Doc) =>
	(a.data.sidebar?.order ?? 999) - (b.data.sidebar?.order ?? 999) || a.data.title.localeCompare(b.data.title);

/** Pages directly inside a folder (not in subfolders), excluding the folder's index. */
export const inFolder = (pages: Doc[], dir: string) =>
	pages
		.filter((e) => {
			const s = slugOf(e);
			return s.startsWith(`${dir}/`) && !s.slice(dir.length + 1).includes('/');
		})
		.sort(byOrder);

/** Pages anywhere below a folder. */
export const below = (pages: Doc[], dir: string) => pages.filter((e) => slugOf(e).startsWith(`${dir}/`));
