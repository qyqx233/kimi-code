/**
 * Experimental REST endpoint flag for Web Search.
 *
 * Registers the opt-in `POST /api/v1/web-search` surface. The endpoint reuses
 * the configured WebSearch provider and is disabled by default because it
 * makes a model tool directly callable over the server API.
 */

import { type FlagDefinitionInput, registerFlagDefinition } from '@moonshot-ai/agent-core-v2';

export const WEB_SEARCH_REST_API_FLAG_ID = 'web-search-rest-api';

export const webSearchRestApiFlag: FlagDefinitionInput = {
  id: WEB_SEARCH_REST_API_FLAG_ID,
  title: 'Web Search REST API',
  description: 'Expose the configured Web Search provider through POST /api/v1/web-search.',
  env: 'KIMI_CODE_EXPERIMENTAL_WEB_SEARCH_REST_API',
  default: false,
  surface: 'core',
};

registerFlagDefinition(webSearchRestApiFlag);
