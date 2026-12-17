// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { unified } from '@astrojs/markdown-remark';
import { buildSidebar } from './src/navigation.mjs';
import remarkBreaks from 'remark-breaks';
import remarkSources from './src/plugins/remark-sources.mjs';
import remarkCitations from './src/plugins/remark-citations.mjs';
import rehypeFootnotesLabel from './src/plugins/rehype-footnotes-label.mjs';

// https://astro.build/config
export default defineConfig({
	// TODO: set to the final domain before going live (used for the sitemap and canonical URLs).
	// site: 'https://armorandarrows.org',
	redirects: { '/': '/en/' },
	markdown: {
		// The remark/rehype pipeline, so our own plugins can run:
		// typed quotes (:::bible, :::quran, …) and citations ([@key]).
		processor: unified({
			// remark-breaks: a single line break is a line break, as it was in Obsidian.
			remarkPlugins: [remarkBreaks, remarkSources, remarkCitations],
			rehypePlugins: [rehypeFootnotesLabel],
			remarkRehype: { footnoteLabel: 'Notes', footnoteLabelTagName: 'h2', footnoteLabelProperties: {} },
		}),
	},
	integrations: [
		starlight({
			title: 'Armor and Arrows',
			description: 'Answers to difficult questions about the Christian faith, and questions about the claims of Islam, from the sources.',
			logo: { src: './src/assets/logo.png', alt: 'Armor and Arrows' },
			favicon: '/favicon.png',
			defaultLocale: 'en',
			locales: {
				en: { label: 'English', lang: 'en' },
				nl: { label: 'Nederlands', lang: 'nl' },
			},
			sidebar: buildSidebar(),
			customCss: [
				'@fontsource-variable/source-serif-4/opsz.css',
				'@fontsource-variable/source-serif-4/opsz-italic.css',
				'@fontsource-variable/figtree/wght.css',
				'@fontsource-variable/figtree/wght-italic.css',
				'@fontsource-variable/noto-naskh-arabic/wght.css',
				'@fontsource-variable/noto-serif-hebrew/wght.css',
				'./src/styles/theme.css',
				'./src/styles/content.css',
			],
			components: {
				MarkdownContent: './src/components/MarkdownContent.astro',
			},
			tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
			lastUpdated: true,
		}),
	],
});
