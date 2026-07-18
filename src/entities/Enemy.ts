import type { Bounds, EnemyKind } from "../core/types";

const ENEMY_STATS: Readonly<Record<EnemyKind, { width: number; height: number; health: number; score: number }>> = {
  grunt: { width: 38, height: 26, health: 1, score: 100 },
  tank: { width: 46, height: 32, health: 3, score: 300 },
  diver: { width: 36, height: 30, health: 1, score: 220 },
  boss: { width: 180, height: 82, health: 60, score: 5000 },
};

export class Enemy implements Bounds {
  public x: number;
  public y: number;
  public readonly width: number;
  public readonly height: number;
  public health: number;
  public readonly maxHealth: number;
  public readonly scoreValue: number;
  public active = true;
  public mode: "formation" | "diving" = "formation";
  public diveTime = 0;
  public diveOriginX = 0;
  public diveTargetX = 0;

  public constructor(
    public readonly kind: EnemyKind,
    public readonly formationX: number,
    public readonly formationY: number,
    public readonly phase: number,
    wave: number,
  ) {
    const stats = ENEMY_STATS[kind];
    this.width = stats.width;
    this.height = stats.height;
    this.maxHealth = kind === "boss" ? stats.health + Math.max(0, wave - 5) * 4 : stats.health;
    this.health = this.maxHealth;
    this.scoreValue = stats.score;
    this.x = formationX;
    this.y = formationY;
  }

  public damage(amount: number): boolean {
    this.health = Math.max(0, this.health - amount);
    if (this.health === 0) {
      this.active = false;
      return true;
    }
    return false;
  }
}

