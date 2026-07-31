import { startServer } from './start';

const host = process.env['KIMI_SERVER_HOST'] ?? '127.0.0.1';
const port = Number(process.env['KIMI_SERVER_PORT'] ?? '58627');
const logLevel = process.env['KIMI_SERVER_LOG_LEVEL'] ?? 'info';
const webAssetsDir = process.env['KIMI_SERVER_WEB_ASSETS_DIR'];
const insecureNoTls = process.env['KIMI_SERVER_INSECURE_NO_TLS'] === 'true';

async function main(): Promise<void> {
  const server = await startServer({
    host,
    port,
    insecureNoTls,
    logLevel: logLevel as 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal',
    webAssetsDir,
    version: process.env['KIMI_SERVER_VERSION'] ?? '0.0.0-standalone',
  });

  server.app.log.info(
    { address: `${server.host}:${String(server.port)}` },
    'Kimi Code standalone server is running',
  );

  const shutdown = async (signal: string): Promise<void> => {
    server.app.log.info({ signal }, 'shutting down');
    await server.close();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});
