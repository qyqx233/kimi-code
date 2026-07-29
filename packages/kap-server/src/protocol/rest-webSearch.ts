/** Wire shapes for the configured Web Search REST endpoint. */

import { z } from 'zod';

export const webSearchRequestSchema = z.object({
  query: z.string().trim().min(1),
});
export type WebSearchRequest = z.infer<typeof webSearchRequestSchema>;

export const webSearchResultSchema = z.object({
  title: z.string(),
  url: z.string(),
  snippet: z.string(),
  site_name: z.string().optional(),
  date: z.string().optional(),
});

export const webSearchResponseSchema = z.object({
  results: z.array(webSearchResultSchema),
});
export type WebSearchResponse = z.infer<typeof webSearchResponseSchema>;
