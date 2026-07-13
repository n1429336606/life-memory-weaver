import type { BiographyProject } from "./types.js";

export function validateProject(value: unknown): asserts value is BiographyProject {
  if (!value || typeof value !== "object") throw new Error("项目必须是 JSON 对象");
  const project = value as Partial<BiographyProject>;
  if (!project.projectId || !project.title || !project.subject?.displayName) {
    throw new Error("缺少 projectId、title 或 subject.displayName");
  }
  if (!Array.isArray(project.memories)) throw new Error("memories 必须是数组");
  const ids = new Set<string>();
  project.memories.forEach((memory, index) => {
    if (!memory.id || !memory.title || !memory.summary) throw new Error(`第${index + 1}条记忆缺少 id、title 或 summary`);
    if (ids.has(memory.id)) throw new Error(`记忆编号重复：${memory.id}`);
    ids.add(memory.id);
    if (!Array.isArray(memory.domains) || !Array.isArray(memory.tags)) throw new Error(`记忆 ${memory.id} 的 domains/tags 必须是数组`);
    if (!memory.privacy || typeof memory.subjectConsent !== "boolean") throw new Error(`记忆 ${memory.id} 缺少隐私或授权字段`);
  });
}
