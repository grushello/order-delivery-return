import { After, AfterAll, Before, BeforeAll } from '@cucumber/cucumber';
import { type ChildProcess, spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { OrderFlowWorld } from './world.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const testsRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(testsRoot, '..');
const orderApiDir = path.join(repoRoot, 'apps', 'order-api');

let resolvedBaseUrl = '';
let spawnedServer: ChildProcess | null = null;

async function isReachable(url: string): Promise<boolean> {
  try {
    const response = await fetch(`${url}/products`, {
      signal: AbortSignal.timeout(1000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function startLocalBddServer(): Promise<string> {
  const tsxEntry = pathToFileURL(
    path.join(testsRoot, 'node_modules', 'tsx', 'dist', 'loader.mjs'),
  ).href;
  const serverEntry = path.join(orderApiDir, 'test', 'bdd-server.ts');

  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      ['--import', tsxEntry, serverEntry],
      {
        cwd: orderApiDir,
        env: { ...process.env, PORT: '0' },
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    );

    spawnedServer = child;

    const timeout = setTimeout(() => {
      child.kill();
      reject(new Error('Timed out waiting for local BDD server to start'));
    }, 20000);

    let stderrBuffer = '';

    child.stdout?.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf8');
      const match = /BDD_SERVER_URL=(http:\/\/[^\s]+)/.exec(text);
      if (match) {
        clearTimeout(timeout);
        resolve(match[1]);
      }
    });

    child.stderr?.on('data', (chunk: Buffer) => {
      stderrBuffer += chunk.toString('utf8');
    });

    child.on('exit', (code) => {
      if (!resolvedBaseUrl) {
        clearTimeout(timeout);
        reject(
          new Error(
            `Local BDD server exited early (code ${code ?? 'unknown'}): ${stderrBuffer}`,
          ),
        );
      }
    });
  });
}

BeforeAll({ timeout: 25000 }, async () => {
  const explicitUrl = process.env.API_URL?.trim();
  if (explicitUrl) {
    resolvedBaseUrl = explicitUrl.replace(/\/+$/, '');
    return;
  }

  const defaultLocalUrl = 'http://127.0.0.1:3001';
  if (await isReachable(defaultLocalUrl)) {
    resolvedBaseUrl = defaultLocalUrl;
    return;
  }

  resolvedBaseUrl = await startLocalBddServer();
});

Before(function (this: OrderFlowWorld) {
  this.baseUrl = resolvedBaseUrl;
});

After(async function (this: OrderFlowWorld) {
  for (const id of this.createdProductIds) {
    try {
      await fetch(`${this.baseUrl}/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    } catch {
      // Ignore cleanup errors for already-deleted products
    }
  }
  this.createdProductIds = [];
});

AfterAll(async () => {
  if (spawnedServer) {
    spawnedServer.kill('SIGTERM');
    spawnedServer = null;
  }
});
