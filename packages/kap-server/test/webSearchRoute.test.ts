import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  IWebSearchProviderService,
  type IWebSearchProviderService as WebSearchProviderService,
} from '@moonshot-ai/agent-core-v2';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type RunningServer, startServer } from '../src/start';
import { authedFetch } from './helpers/auth';

describe('server-v2 /api/v1/web-search', () => {
  let server: RunningServer | undefined;
  let home: string | undefined;
  let base: string;

  beforeEach(async () => {
    home = await mkdtemp(join(tmpdir(), 'kimi-server-v2-web-search-'));
    await writeFile(
      join(home, 'config.toml'),
      '[experimental]\nweb-search-rest-api = true\n',
      'utf8',
    );
  });

  afterEach(async () => {
    if (server !== undefined) {
      await server.close();
      server = undefined;
    }
    if (home !== undefined) {
      await rm(home, { recursive: true, force: true });
      home = undefined;
    }
  });

  async function start(provider: WebSearchProviderService): Promise<void> {
    server = await startServer({
      host: '127.0.0.1',
      port: 0,
      homeDir: home,
      logLevel: 'silent',
      seeds: [[IWebSearchProviderService, provider]],
    });
    base = `http://127.0.0.1:${server.port}`;
  }

  it('returns results from the configured provider', async () => {
    const search = vi.fn(async () => [
      {
        title: 'Example result',
        url: 'https://example.test/result',
        snippet: 'A test result.',
        siteName: 'example.test',
        date: '2026-07-29',
      },
    ]);
    await start({
      _serviceBrand: undefined,
      getWebSearchProvider: () => ({ search }),
    });

    const response = await authedFetch(server!, base, '/api/v1/web-search', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: 'latest example' }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      code: 0,
      data: {
        results: [
          {
            title: 'Example result',
            url: 'https://example.test/result',
            snippet: 'A test result.',
            site_name: 'example.test',
            date: '2026-07-29',
          },
        ],
      },
    });
    expect(search).toHaveBeenCalledWith('latest example');
  });

  it('reports an unavailable provider without making an upstream request', async () => {
    await start({
      _serviceBrand: undefined,
      getWebSearchProvider: () => undefined,
    });

    const response = await authedFetch(server!, base, '/api/v1/web-search', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: 'latest example' }),
    });

    await expect(response.json()).resolves.toMatchObject({
      code: 60002,
      msg: 'Web search is not configured.',
      data: null,
    });
  });
});
