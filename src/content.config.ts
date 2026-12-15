import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';

export const collections = {
	docs: defineCollection({
		loader: docsLoader(),
		schema: docsSchema({
			extend: z.object({
				/** The objection as people raise it, or the question to put to a Muslim. Shown above the article. */
				question: z.string().optional(),
				/** Two or three sentences you could say in a conversation. Shown above the article and on Quick answers. */
				answer: z.string().optional(),
				/** What kind of page this is. See .claude/skills/write-article. */
				kind: z.enum(['guide', 'evidence', 'objection', 'challenge', 'reference']).optional(),
				/**
				 * Editorial status:
				 * migrated – converted from Obsidian, not yet rewritten
				 * draft    – being rewritten
				 * review   – rewritten, waiting for the author's approval
				 * final    – approved
				 */
				status: z.enum(['migrated', 'draft', 'review', 'final']).default('final'),
				/** Slugs (without locale) of related pages, e.g. "answering-objections/about-god/is-the-trinity-biblical". */
				related: z.array(z.string()).default([]),
				/** People pages: years the person lived. */
				lived: z.string().optional(),
				/** Path of the original Obsidian note this page came from. */
				source: z.string().optional(),
			}),
		}),
	}),
	i18n: defineCollection({
		loader: i18nLoader(),
		schema: i18nSchema({
			extend: z.object({
				'aa.objection': z.string().optional(),
				'aa.challenge': z.string().optional(),
				'aa.question': z.string().optional(),
				'aa.shortAnswer': z.string().optional(),
				'aa.related': z.string().optional(),
				'aa.lived': z.string().optional(),
				'aa.search': z.string().optional(),
				'aa.pageCount': z.string().optional(),
				'aa.quickAnswersEmpty': z.string().optional(),
				'aa.foundOn': z.string().optional(),
			}),
		}),
	}),
};
