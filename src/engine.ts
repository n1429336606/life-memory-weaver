import type {
  BiographyChapter,
  BiographyProject,
  GrowthArc,
  MemoryConnection,
  MemoryRecord,
  PortraitDimension,
  WeaveResult,
} from "./types.js";

const unique = <T>(values: T[]): T[] => [...new Set(values)];

function dateKey(memory: MemoryRecord): number {
  if (memory.date) {
    const parsed = Date.parse(memory.date.length === 4 ? `${memory.date}-01-01` : memory.date);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return memory.age === undefined ? Number.MAX_SAFE_INTEGER : memory.age * 366 * 86_400_000;
}

function intersect(a: string[], b: string[]): string[] {
  const right = new Set(b.map((item) => item.toLowerCase()));
  return unique(a.filter((item) => right.has(item.toLowerCase())));
}

function peopleNames(memory: MemoryRecord): string[] {
  return (memory.people ?? []).map((person) => person.name);
}

export function connectMemories(memories: MemoryRecord[]): MemoryConnection[] {
  const ordered = [...memories].sort((a, b) => dateKey(a) - dateKey(b));
  const connections: MemoryConnection[] = [];

  for (let i = 0; i < ordered.length; i += 1) {
    for (let j = i + 1; j < ordered.length; j += 1) {
      const left = ordered[i];
      const right = ordered[j];
      const reasons: string[] = [];
      let score = 0;

      const domains = intersect(left.domains, right.domains);
      const tags = intersect(left.tags, right.tags);
      const people = intersect(peopleNames(left), peopleNames(right));
      if (domains.length) {
        score += Math.min(3, domains.length * 2);
        reasons.push(`共同领域：${domains.join("、")}`);
      }
      if (tags.length) {
        score += Math.min(3, tags.length);
        reasons.push(`共同主题：${tags.join("、")}`);
      }
      if (people.length) {
        score += 3;
        reasons.push(`共同人物：${people.join("、")}`);
      }
      if (left.location && left.location === right.location) {
        score += 1;
        reasons.push(`共同地点：${left.location}`);
      }
      if (left.turningPoint || right.turningPoint) score += 1;

      if (score >= 3) connections.push({ from: left.id, to: right.id, score, reasons });
    }
  }

  return connections.sort((a, b) => b.score - a.score || a.from.localeCompare(b.from));
}

export function buildGrowthArcs(memories: MemoryRecord[]): GrowthArc[] {
  const domains = unique(memories.flatMap((memory) => memory.domains));
  return domains
    .map((domain) => {
      const relevant = memories
        .filter((memory) => memory.domains.includes(domain))
        .sort((a, b) => dateKey(a) - dateKey(b));
      const tagCounts = new Map<string, number>();
      relevant.flatMap((memory) => memory.tags).forEach((tag) => tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1));
      return {
        domain,
        start: relevant.at(0)?.date,
        end: relevant.at(-1)?.date,
        memoryIds: relevant.map((memory) => memory.id),
        turningPoints: relevant.filter((memory) => memory.turningPoint).map((memory) => memory.id),
        recurringTags: [...tagCounts.entries()].filter(([, count]) => count > 1).map(([tag]) => tag),
        statedLessons: unique(relevant.map((memory) => memory.lesson).filter((value): value is string => Boolean(value))),
      };
    })
    .sort((a, b) => b.memoryIds.length - a.memoryIds.length || a.domain.localeCompare(b.domain));
}

const portraitRules: Array<{ dimension: string; domains: string[] }> = [
  { dimension: "学习与认知", domains: ["学习", "教育", "阅读", "创造"] },
  { dimension: "关系与依恋", domains: ["家庭", "友情", "爱情", "社群"] },
  { dimension: "事业与责任", domains: ["工作", "事业", "责任", "服务"] },
  { dimension: "逆境与韧性", domains: ["挫折", "健康", "迁徙", "失去"] },
  { dimension: "价值与精神", domains: ["信念", "价值", "精神", "公益"] },
];

export function buildPortrait(memories: MemoryRecord[]): PortraitDimension[] {
  return portraitRules.flatMap(({ dimension, domains }) => {
    const relevant = memories.filter((memory) => intersect(memory.domains, domains).length > 0);
    if (!relevant.length) return [];
    const observations = unique(
      relevant.flatMap((memory) => [memory.lesson, memory.reflection]).filter((value): value is string => Boolean(value)),
    );
    return [{
      dimension,
      observations: observations.length ? observations : ["现有记忆可作为事实材料，尚不足以形成稳定判断。"],
      memoryIds: relevant.map((memory) => memory.id),
      confidence: relevant.length >= 4 ? "high" : relevant.length >= 2 ? "medium" : "low",
    } satisfies PortraitDimension];
  });
}

function stage(memory: MemoryRecord): { key: number; title: string; period: string } {
  const age = memory.age;
  if (age === undefined) return { key: 99, title: "待考证的时光", period: "时间待考" };
  if (age <= 12) return { key: 1, title: "童年：最初的世界", period: "0—12岁" };
  if (age <= 18) return { key: 2, title: "少年：自我开始成形", period: "13—18岁" };
  if (age <= 30) return { key: 3, title: "青年：选择与远行", period: "19—30岁" };
  if (age <= 45) return { key: 4, title: "成家立业：承担与重构", period: "31—45岁" };
  if (age <= 60) return { key: 5, title: "中年：回望与再出发", period: "46—60岁" };
  return { key: 6, title: "晚年：传承与和解", period: "60岁以后" };
}

export function buildChapters(memories: MemoryRecord[]): BiographyChapter[] {
  const groups = new Map<number, { meta: ReturnType<typeof stage>; memories: MemoryRecord[] }>();
  memories.forEach((memory) => {
    const meta = stage(memory);
    const group = groups.get(meta.key) ?? { meta, memories: [] };
    group.memories.push(memory);
    groups.set(meta.key, group);
  });

  return [...groups.values()]
    .sort((a, b) => a.meta.key - b.meta.key)
    .map(({ meta, memories: group }) => ({
      title: meta.title,
      period: meta.period,
      purpose: `用${group.length}条可追溯记忆呈现这一阶段的环境、选择、关系与内在变化。`,
      memoryIds: group.sort((a, b) => dateKey(a) - dateKey(b)).map((memory) => memory.id),
      suggestedScenes: group
        .filter((memory) => memory.turningPoint || (memory.actions?.length ?? 0) > 0)
        .map((memory) => memory.title),
    }));
}

export function weaveBiography(project: BiographyProject): WeaveResult {
  const timeline = [...project.memories].sort((a, b) => dateKey(a) - dateKey(b));
  const undated = timeline.filter((memory) => !memory.date && memory.age === undefined);
  const noEvidence = timeline.filter((memory) => !(memory.evidence?.length));
  const cautions: string[] = [];
  if (undated.length) cautions.push(`${undated.length}条记忆缺少时间或年龄，需要进一步访谈考证。`);
  if (noEvidence.length) cautions.push(`${noEvidence.length}条记忆没有外部证据，应在传记中标注为个人回忆。`);
  cautions.push("人物画像仅是基于已录入材料的线索归纳，不是心理诊断或事实裁决。", "公开前必须再次核对本人及相关人物的授权。" );

  return {
    subject: project.subject.displayName,
    memoryCount: timeline.length,
    timeline,
    connections: connectMemories(timeline),
    growthArcs: buildGrowthArcs(timeline),
    portrait: buildPortrait(timeline),
    chapters: buildChapters(timeline),
    cautions,
  };
}
