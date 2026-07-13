export type DatePrecision = "day" | "month" | "year" | "approximate" | "unknown";
export type PrivacyLevel = "public" | "private" | "sensitive";

export interface PersonRef {
  name: string;
  role?: string;
  consentToPublish?: boolean;
}

export interface MemoryRecord {
  id: string;
  title: string;
  date?: string;
  datePrecision: DatePrecision;
  age?: number;
  summary: string;
  location?: string;
  people?: PersonRef[];
  domains: string[];
  tags: string[];
  emotions?: string[];
  actions?: string[];
  reflection?: string;
  lesson?: string;
  turningPoint?: boolean;
  evidence?: string[];
  privacy: PrivacyLevel;
  subjectConsent: boolean;
}

export interface BiographyProject {
  projectId: string;
  title: string;
  subject: {
    displayName: string;
    birthYear?: number;
  };
  memories: MemoryRecord[];
}

export interface MemoryConnection {
  from: string;
  to: string;
  score: number;
  reasons: string[];
}

export interface GrowthArc {
  domain: string;
  start?: string;
  end?: string;
  memoryIds: string[];
  turningPoints: string[];
  recurringTags: string[];
  statedLessons: string[];
}

export interface PortraitDimension {
  dimension: string;
  observations: string[];
  memoryIds: string[];
  confidence: "low" | "medium" | "high";
}

export interface BiographyChapter {
  title: string;
  period: string;
  purpose: string;
  memoryIds: string[];
  suggestedScenes: string[];
}

export interface WeaveResult {
  subject: string;
  memoryCount: number;
  timeline: MemoryRecord[];
  connections: MemoryConnection[];
  growthArcs: GrowthArc[];
  portrait: PortraitDimension[];
  chapters: BiographyChapter[];
  cautions: string[];
}
