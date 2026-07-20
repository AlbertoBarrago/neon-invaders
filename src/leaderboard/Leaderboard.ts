import type { LeaderboardEntry } from "../core/types";

const STORAGE_KEY = "neon-invaders-leaderboard-v1";
const MAX_ENTRIES = 10;

export class Leaderboard {
  private entries: LeaderboardEntry[] = this.load();

  public get scores(): readonly LeaderboardEntry[] {
    return this.entries;
  }

  public qualifies(score: number): boolean {
    if (score <= 0) {
      return false;
    }
    const lowestScore = this.entries.at(-1)?.score ?? 0;
    return this.entries.length < MAX_ENTRIES || score > lowestScore;
  }

  public add(initials: string, score: number, wave: number): void {
    const normalizedInitials = initials.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
    if (normalizedInitials.length !== 3 || !this.qualifies(score)) {
      return;
    }
    this.entries = [
      ...this.entries,
      {
        initials: normalizedInitials,
        score: Math.max(0, Math.round(score)),
        wave: Math.max(1, Math.round(wave)),
        achievedAt: new Date().toISOString(),
      },
    ]
      .sort((first, second) => second.score - first.score || second.wave - first.wave)
      .slice(0, MAX_ENTRIES);
    this.save();
  }

  private load(): LeaderboardEntry[] {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed
        .filter((value): value is LeaderboardEntry => this.isValidEntry(value))
        .sort((first, second) => second.score - first.score || second.wave - first.wave)
        .slice(0, MAX_ENTRIES);
    } catch {
      return [];
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.entries));
    } catch {
      // The leaderboard remains available for the current session when storage is restricted.
    }
  }

  private isValidEntry(value: unknown): value is LeaderboardEntry {
    if (typeof value !== "object" || value === null) {
      return false;
    }
    const entry = value as Record<string, unknown>;
    return (
      typeof entry.initials === "string" &&
      /^[A-Z0-9]{3}$/.test(entry.initials) &&
      typeof entry.score === "number" &&
      Number.isFinite(entry.score) &&
      Number.isInteger(entry.score) &&
      entry.score >= 0 &&
      typeof entry.wave === "number" &&
      Number.isFinite(entry.wave) &&
      Number.isInteger(entry.wave) &&
      entry.wave >= 1 &&
      typeof entry.achievedAt === "string" &&
      !Number.isNaN(Date.parse(entry.achievedAt))
    );
  }
}
