export interface Vector2 {
  x: number;
  y: number;
}

export interface Bounds extends Vector2 {
  width: number;
  height: number;
}

export type GameState = "menu" | "playing" | "paused" | "nameEntry" | "gameOver";
export type EnemyKind = "grunt" | "tank" | "diver" | "boss";
export type PowerUpKind = "triple" | "laser" | "shield" | "slowMotion" | "extraLife" | "nuke";
export type ProjectileOwner = "player" | "enemy";

export interface LeaderboardEntry {
  initials: string;
  score: number;
  wave: number;
  achievedAt: string;
}

export interface GameSnapshot {
  state: GameState;
  score: number;
  highScore: number;
  wave: number;
  combo: number;
  comboMultiplier: number;
  comboRatio: number;
  lives: number;
  activePowerUp: PowerUpKind | null;
  powerUpRatio: number;
  bossHealth: number | null;
  bossMaxHealth: number | null;
  transitionAge: number;
  leaderboard: readonly LeaderboardEntry[];
  pendingInitials: string;
  musicEnabled: boolean;
}
