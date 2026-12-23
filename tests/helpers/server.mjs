/**
 * Starts the same static server the operator uses, `python3 -m http.server`,
 * bound to loopback for the test run and terminated in teardown
 * (CODEBASE.md section 6.7). Modules need a JavaScript content type, which a
 * `file://` open cannot provide, so tests always run over HTTP.
 */

import { spawn } from 'node:child_process';
import { once } from 'node:events';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC_DIR = path.resolve(fileURLToPath(import.meta.url), '..', '..', '..', 'src');
const START_TIMEOUT_MS = 10_000;
const EXIT_GRACE_MS = 2_000;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function portAnswers(port) {
  const socket = net.connect({ host: '127.0.0.1', port });
  try {
    await once(socket, 'connect');
    return true;
  } catch {
    // Connection refused means the server is not listening yet.
    return false;
  } finally {
    socket.destroy();
  }
}

async function readAssignedPort(child) {
  return new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(() => {
      reject(new Error('The test server did not report its port in time.'));
    }, START_TIMEOUT_MS);
    if (!child.stdout) {
      // Spawn failed before pipes were attached; the 'error' event reports it.
      return;
    }
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      output += chunk;
      const match = output.match(/port (\d+)/);
      if (match) {
        clearTimeout(timer);
        resolve(Number(match[1]));
      }
    });
    child.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`The test server exited before starting (code ${code}).`));
    });
    child.once('error', (error) => {
      clearTimeout(timer);
      reject(
        new Error(`Could not start python3 for the test server: ${error.message}`, {
          cause: error,
        }),
      );
    });
  });
}

/**
 * Start the static server for `src/`. `APP_PORT` pins a fixed port;
 * the default `0` lets the operating system pick a free one so parallel
 * test files never collide.
 * @returns {Promise<{ url: string, port: number, close: () => Promise<void> }>}
 */
export async function startServer() {
  const requested = Number.parseInt(process.env.APP_PORT ?? '0', 10);
  if (!Number.isInteger(requested) || requested < 0 || requested > 65535) {
    throw new Error(`APP_PORT must be a TCP port number or 0, got "${process.env.APP_PORT}".`);
  }

  const child = spawn(
    'python3',
    ['-u', '-m', 'http.server', String(requested), '--bind', '127.0.0.1', '--directory', SRC_DIR],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );
  // Drain stderr so a full pipe can never block the server process.
  if (child.stderr) {
    child.stderr.resume();
  }

  let closed = false;
  const close = async () => {
    if (closed) {
      return;
    }
    closed = true;
    if (child.exitCode !== null) {
      return;
    }
    child.kill('SIGTERM');
    // Never hang teardown: race the exit event against a short grace period.
    // `once()` rejects when the child reports 'error' instead of exiting, and a
    // nameless swallow there would hide a python process left behind with its
    // port still bound, so both outcomes are named on stderr.
    const exited = once(child, 'exit').then(
      () => 'exited',
      (error) => `reported an error: ${error.message}`,
    );
    const outcome = await Promise.race([exited, delay(EXIT_GRACE_MS).then(() => 'still running')]);
    if (outcome !== 'exited') {
      process.stderr.write(`Test server pid ${child.pid} ${outcome} after SIGTERM.\n`);
    }
  };

  let port;
  try {
    port = await readAssignedPort(child);
    const deadline = Date.now() + START_TIMEOUT_MS;
    while (!(await portAnswers(port))) {
      if (Date.now() > deadline) {
        await close();
        throw new Error(`The test server never answered on port ${port}.`);
      }
      await delay(50);
    }
  } catch (error) {
    await close();
    throw error;
  }

  return { url: `http://127.0.0.1:${port}/`, port, close };
}
