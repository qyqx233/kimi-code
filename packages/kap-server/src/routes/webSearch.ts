/**
 * `/web-search` route handler.
 *
 * Exposes the App-scoped WebSearch provider as an authenticated REST endpoint
 * when the `web-search-rest-api` experimental flag is enabled. The provider
 * owns OAuth/API-key resolution and the route only validates and projects the
 * wire payload.
 */

import {
  IFlagService,
  IWebSearchProviderService,
  type Scope,
  type WebSearchResult,
} from '@moonshot-ai/agent-core-v2';

import { errEnvelope, okEnvelope } from '../envelope';
import { requestLog } from '../lib/requestLog';
import { defineRoute } from '../middleware/defineRoute';
import { ErrorCode } from '../protocol/error-codes';
import {
  webSearchRequestSchema,
  webSearchResponseSchema,
  type WebSearchResponse,
} from '../protocol/rest-webSearch';
import { WEB_SEARCH_REST_API_FLAG_ID } from '../webSearchFlag';

interface WebSearchRouteHost {
  post(
    path: string,
    options: { preHandler: unknown[]; schema?: Record<string, unknown> },
    handler: (
      req: { id: string; body: unknown },
      reply: { send(payload: unknown): unknown },
    ) => Promise<void> | void,
  ): unknown;
}

function toWireResult(result: WebSearchResult): WebSearchResponse['results'][number] {
  return {
    title: result.title,
    url: result.url,
    snippet: result.snippet,
    site_name: result.siteName,
    date: result.date,
  };
}

export function registerWebSearchRoute(app: WebSearchRouteHost, core: Scope): void {
  if (!core.accessor.get(IFlagService).enabled(WEB_SEARCH_REST_API_FLAG_ID)) return;

  const route = defineRoute(
    {
      method: 'POST',
      path: '/web-search',
      body: webSearchRequestSchema,
      success: { data: webSearchResponseSchema },
      errors: {
        [ErrorCode.TOOL_NOT_AVAILABLE]: {},
        [ErrorCode.TOOL_EXECUTION_FAILED]: {},
      },
      description: 'Search the web through the configured Web Search provider',
      tags: ['web-search'],
    },
    async (req, reply) => {
      const provider = core.accessor.get(IWebSearchProviderService).getWebSearchProvider();
      if (provider === undefined) {
        reply.send(
          errEnvelope(
            ErrorCode.TOOL_NOT_AVAILABLE,
            'Web search is not configured.',
            req.id,
          ),
        );
        return;
      }

      try {
        const results = await provider.search(req.body.query);
        reply.send(okEnvelope({ results: results.map(toWireResult) }, req.id));
      } catch (error) {
        requestLog(req)?.error({ err: error }, 'web search request failed');
        reply.send(
          errEnvelope(ErrorCode.TOOL_EXECUTION_FAILED, 'Web search request failed.', req.id),
        );
      }
    },
  );
  app.post(route.path, route.options, route.handler as Parameters<WebSearchRouteHost['post']>[2]);
}
