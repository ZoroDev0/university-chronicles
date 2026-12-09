#!/usr/bin/env node
/**
 * Runs the Next.js CLI from the canonical path of this folder.
 *
 * Why: on Windows, a terminal opened as `d:\...` (lowercase drive letter, as VS Code
 * often does) makes webpack see two spellings of the same files. It then bundles the
 * App Router's context modules twice and the production site crashes on load with
 * "invariant expected layout router to be mounted". realpathSync.native returns the
 * true casing (`D:\...`), so every path Next computes is consistent.
 *
 * Usage (via package.json scripts): node scripts/next.mjs <dev|build|start|...> [args]
 */
import { spawn } from "node:child_process";
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = realpathSync.native(resolve(dirname(fileURLToPath(import.meta.url)), ".."));
const require = createRequire(resolve(appDir, "package.json"));
const nextBin = require.resolve("next/dist/bin/next");

const env = { ...process.env, PWD: appDir, INIT_CWD: appDir };
const child = spawn(process.execPath, [nextBin, ...process.argv.slice(2)], { cwd: appDir, env, stdio: "inherit" });

for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
