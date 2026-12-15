// Work out a Markdown file's locale from its path: src/content/docs/<locale>/…
export const LOCALES = ['en', 'nl'];

export function localeOf(file) {
	const path = (file?.history?.[0] ?? file?.path ?? '').replaceAll('\\', '/');
	const match = path.match(/\/content\/docs\/([a-z]{2})\//);
	return match && LOCALES.includes(match[1]) ? match[1] : 'en';
}
