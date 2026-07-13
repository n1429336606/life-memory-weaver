import assert from "node:assert/strict";
import test from "node:test";
import { createPublicProject, redactContacts } from "../src/privacy.js";
import type { BiographyProject } from "../src/types.js";

test("redacts phone, email and identity numbers", () => {
  const text = "电话13812345678，邮箱a@example.com，证件110101199001011234";
  const result = redactContacts(text);
  assert.equal(result.includes("13812345678"), false);
  assert.equal(result.includes("a@example.com"), false);
  assert.equal(result.includes("110101199001011234"), false);
});

test("public export excludes non-public records and pseudonymizes people", () => {
  const base = { datePrecision: "year" as const, domains: [], tags: [], subjectConsent: true };
  const project: BiographyProject = {
    projectId: "p",
    title: "t",
    subject: { displayName: "某人", birthYear: 1980 },
    memories: [
      { ...base, id: "1", title: "公开", summary: "摘要", privacy: "public", people: [{ name: "张三", role: "朋友" }] },
      { ...base, id: "2", title: "私密", summary: "摘要", privacy: "private" }
    ]
  };
  const result = createPublicProject(project);
  assert.equal(result.memories.length, 1);
  assert.equal(result.memories[0].people?.[0].name, "相关人物1");
  assert.equal(result.subject.birthYear, undefined);
});
