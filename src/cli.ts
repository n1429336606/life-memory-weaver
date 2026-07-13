#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { createPublicProject } from "./privacy.js";
import { validateProject } from "./validate.js";
import { weaveBiography } from "./engine.js";

async function main(): Promise<void> {
  const [command, file] = process.argv.slice(2);
  if (!command || !file || !["weave", "public"].includes(command)) {
    console.error("用法: node dist/src/cli.js <weave|public> <project.json>");
    process.exitCode = 1;
    return;
  }
  const value: unknown = JSON.parse(await readFile(file, "utf8"));
  validateProject(value);
  const result = command === "public" ? createPublicProject(value) : weaveBiography(value);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
