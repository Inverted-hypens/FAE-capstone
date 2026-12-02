import { briefSchema, personalityTraits, type Brief } from "@/lib/brief";

/**
 * Carries the submitted brief from the form to the results page.
 * Stored in localStorage (this browser only), keyed by board id.
 * Every access is guarded: storage can be blocked or empty.
 */
const storageKey = (boardId: string) => `brief:${boardId}`;
const LAST_BRIEF_KEY = "brief:last";

const STRING_FIELDS = [
  "brandName",
  "industry",
  "description",
  "audience",
  "goals",
  "competitors",
  "keywords",
  "colors",
] as const;

const VALID_TRAITS = new Set<string>(personalityTraits);
type PersonalityTrait = (typeof personalityTraits)[number];

function isPersonalityTrait(value: unknown): value is PersonalityTrait {
  return typeof value === "string" && VALID_TRAITS.has(value);
}

export function saveBrief(boardId: string, brief: Brief): void {
  try {
    localStorage.setItem(storageKey(boardId), JSON.stringify(brief));
  } catch {
    // Storage blocked or full: the results page will show its "no brief" state.
  }
}

/** Raw string snapshot, used with useSyncExternalStore (must be a stable primitive). */
export function readRawBrief(boardId: string): string | null {
  try {
    return localStorage.getItem(storageKey(boardId));
  } catch {
    return null;
  }
}

/** Re-validates stored data, since anything in localStorage is untrusted. */
export function parseBrief(raw: string | null): Brief | null {
  if (!raw) return null;
  try {
    const parsed = briefSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveLastBrief(values: Partial<Brief>): void {
  try {
    localStorage.setItem(LAST_BRIEF_KEY, JSON.stringify(values));
  } catch {
    // Storage blocked or full: draft persistence is best-effort.
  }
}

/**
 * Reads and sanitizes the last draft or submitted brief without applying the
 * strict submit schema, keeping only known fields with valid types.
 */
export function readLastBrief(): Partial<Brief> | null {
  try {
    const raw = localStorage.getItem(LAST_BRIEF_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return null;
    }

    const record = parsed as Record<string, unknown>;
    const sanitized: Partial<Brief> = {};
    let hasValidValue = false;

    for (const field of STRING_FIELDS) {
      const value = record[field];
      if (typeof value === "string") {
        sanitized[field] = value;
        if (value.trim().length > 0) {
          hasValidValue = true;
        }
      }
    }

    if (Array.isArray(record.personalityTraits)) {
      const validTraits = Array.from(
        new Set(record.personalityTraits.filter(isPersonalityTrait)),
      );
      if (validTraits.length > 0) {
        sanitized.personalityTraits = validTraits;
        hasValidValue = true;
      }
    }

    return hasValidValue ? sanitized : null;
  } catch {
    return null;
  }
}

export function clearLastBrief(): void {
  try {
    localStorage.removeItem(LAST_BRIEF_KEY);
  } catch {
    // Storage blocked: ignore.
  }
}