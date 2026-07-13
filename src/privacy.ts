import type { BiographyProject, MemoryRecord, PersonRef } from "./types.js";

const contactPatterns = [
  /\b1[3-9]\d{9}\b/g,
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
  /\b\d{17}[\dXx]\b/g,
];

export function redactContacts(text: string): string {
  return contactPatterns.reduce((result, pattern) => result.replace(pattern, "[已隐去]"), text);
}

function publicPerson(person: PersonRef, index: number): PersonRef {
  if (person.consentToPublish) return { ...person, name: redactContacts(person.name) };
  return { name: `相关人物${index + 1}`, role: person.role, consentToPublish: false };
}

export function sanitizeMemoryForPublic(memory: MemoryRecord): MemoryRecord | null {
  if (memory.privacy !== "public" || !memory.subjectConsent) return null;
  return {
    ...memory,
    summary: redactContacts(memory.summary),
    location: memory.location ? redactContacts(memory.location) : undefined,
    reflection: memory.reflection ? redactContacts(memory.reflection) : undefined,
    lesson: memory.lesson ? redactContacts(memory.lesson) : undefined,
    people: memory.people?.map(publicPerson),
    evidence: undefined,
  };
}

export function createPublicProject(project: BiographyProject): BiographyProject {
  return {
    ...project,
    subject: { displayName: project.subject.displayName },
    memories: project.memories
      .map(sanitizeMemoryForPublic)
      .filter((memory): memory is MemoryRecord => memory !== null),
  };
}
