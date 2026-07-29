import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = fileURLToPath(new URL('.', import.meta.url));

const appRoot = resolve(__dirname, '..');
const distRoot = resolve(appRoot, 'dist-standalone');
const intermediatesDir = resolve(distRoot, 'intermediates');
const binDir = resolve(distRoot, 'bin', `${process.platform}-${process.arch}`);
const binPath = resolve(binDir, 'kimi-server');
const bundlePath = resolve(intermediatesDir, 'main.cjs');
const blobPath = resolve(intermediatesDir, 'kimi-server.blob');
const seaConfigPath = resolve(intermediatesDir, 'sea-config.json');

const SEA_SENTINEL_FUSE = 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2';

async function run(cmd, args, options) {
  const { spawn } = await import('node:child_process');
  return new Promise((resolvePromise, reject) => {
    const child = spawn(cmd, args, {
      stdio: 'inherit',
      ...options,
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Command failed with exit code ${code}: ${cmd} ${args.join(' ')}`));
      } else {
        resolvePromise();
      }
    });
  });
}

function postjectPath() {
  // Try to resolve postject from the CLI app first, then fall back to anywhere.
  try {
    return require.resolve('postject/package.json', {
      paths: [resolve(appRoot, '..', '..', 'apps', 'kimi-code')],
    }).replace(/package\.json$/, 'dist/cli.js');
  } catch {
    return require.resolve('postject/package.json').replace(/package\.json$/, 'dist/cli.js');
  }
}

async function main() {
  await mkdir(intermediatesDir, { recursive: true });
  await mkdir(binDir, { recursive: true });

  const seaConfig = {
    main: bundlePath,
    output: blobPath,
    disableExperimentalSEAWarning: true,
    useSnapshot: false,
    useCodeCache: false,
  };
  await writeFile(seaConfigPath, `${JSON.stringify(seaConfig, null, 2)}\n`);

  console.log('Generating SEA blob...');
  await run(process.execPath, ['--experimental-sea-config', seaConfigPath]);

  console.log('Copying Node executable...');
  await copyFile(process.execPath, binPath);

  if (process.platform === 'linux' || process.platform === 'darwin') {
    console.log('Stripping Node executable debug symbols...');
    await run('strip', [binPath]);
  }

  console.log('Injecting SEA blob...');
  const postjectArgs = [binPath, 'NODE_SEA_BLOB', blobPath, '--sentinel-fuse', SEA_SENTINEL_FUSE];
  if (process.platform === 'darwin') {
    postjectArgs.push('--macho-segment-name', 'NODE_SEA');
  }
  await run(process.execPath, [postjectPath(), ...postjectArgs]);

  if (process.platform !== 'win32') {
    await run('chmod', ['755', binPath]);
  }

  console.log(`Standalone server binary: ${binPath}`);
}

await main();
