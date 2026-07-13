import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { weaveBiography } from "../src/engine.js";
import { validateProject } from "../src/validate.js";

async function fixture() {
  const value: unknown = JSON.parse(await readFile("examples/memories.json", "utf8"));
  validateProject(value);
  return value;
}

test("weaves a chronological, traceable biography scaffold", async () => {
  const result = weaveBiography(await fixture());
  assert.equal(result.memoryCount, 6);
  assert.equal(result.timeline[0].id, "M001");
  assert.equal(result.timeline.at(-1)?.id, "M006");
  assert.ok(result.connections.some((connection) => connection.from === "M001" && connection.to === "M002"));
  assert.ok(result.growthArcs.some((arc) => arc.domain === "家庭" && arc.memoryIds.length >= 4));
  assert.ok(result.chapters.every((chapter) => chapter.memoryIds.length > 0));
});

test("portrait observations always carry memory references", async () => {
  const result = weaveBiography(await fixture());
  assert.ok(result.portrait.length > 0);
  assert.ok(result.portrait.every((dimension) => dimension.memoryIds.length > 0));
});

test("rejects duplicate memory ids", () => {
  const value = {
    projectId: "x",
    title: "x",
    subject: { displayName: "x" },
    memories: [
      { id: "M1", title: "a", summary: "a", datePrecision: "year", domains: [], tags: [], privacy: "private", subjectConsent: true },
      { id: "M1", title: "b", summary: "b", datePrecision: "year", domains: [], tags: [], privacy: "private", subjectConsent: true }
    ]
  };
  assert.throws(() => validateProject(value), /编号重复/);
});
