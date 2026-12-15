import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backendDir = resolve(root, "backend");
const frontendDir = resolve(root, "frontend");
const children = [];
let stopping = false;

function start(name, script, args, cwd, env) {
  const child = spawn(process.execPath, [script, ...args], {
    cwd,
    env: { ...process.env, ...env },
    stdio: "inherit",
  });
  children.push({ name, child });
  child.once("error", (error) => {
    console.error(`${name} failed to start: ${error.message}`);
    void stop(1);
  });
  child.once("exit", (code, signal) => {
    if (!stopping) {
      console.error(`${name} stopped${signal ? ` (${signal})` : ` with exit code ${code}`}.`);
      void stop(code || 1);
    }
  });
  return child;
}

async function assertPortAvailable(port) {
  const server = createServer();
  await new Promise((resolvePromise, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolvePromise);
  });
  await new Promise((resolvePromise, reject) => {
    server.close((error) => (error ? reject(error) : resolvePromise()));
  });
}

async function waitForBackend(child) {
  const deadline = Date.now() + 30000;
  let lastError;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Backend exited with code ${child.exitCode}.`);
    }
    try {
      const response = await fetch("http://127.0.0.1:5055/api/health", {
        signal: AbortSignal.timeout(1000),
      });
      if (response.ok) return;
      lastError = new Error(`Backend health check returned HTTP ${response.status}.`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 500));
  }
  throw new Error(`Backend did not become ready: ${lastError?.message ?? "timed out"}`);
}

async function stop(exitCode) {
  if (stopping) return;
  stopping = true;
  for (const { child } of children) {
    if (child.exitCode === null) child.kill();
  }
  await Promise.all(children.map(({ child }) => new Promise((resolvePromise) => {
    if (child.exitCode !== null) {
      resolvePromise();
    } else {
      child.once("exit", resolvePromise);
    }
  })));
  process.exit(exitCode);
}

process.once("SIGINT", () => void stop(0));
process.once("SIGTERM", () => void stop(0));

try {
  for (const port of [5055, 5173]) {
    try {
      await assertPortAvailable(port);
    } catch (error) {
      if (error?.code === "EADDRINUSE") {
        throw new Error(`Port ${port} is already in use. Stop the existing server and try again.`);
      }
      throw error;
    }
  }

  console.log("Starting Shar Mal in local demo mode (database not required).");
  const backend = start(
    "Backend",
    resolve(backendDir, "node_modules", "tsx", "dist", "cli.mjs"),
    ["watch", "src/server.ts"],
    backendDir,
    {
      NODE_ENV: "development",
      PORT: "5055",
      FRONTEND_URL: "http://127.0.0.1:5173",
      SHOW_SAMPLE_LISTINGS: "true",
      SHARMAL_DEMO_MODE: "true",
      VERCEL: "",
    },
  );
  await waitForBackend(backend);
  console.log("Backend ready at http://127.0.0.1:5055.");

  start(
    "Frontend",
    resolve(frontendDir, "node_modules", "vite", "bin", "vite.js"),
    ["--host", "127.0.0.1", "--strictPort"],
    frontendDir,
    { API_URL: "http://127.0.0.1:5055" },
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  await stop(1);
}
