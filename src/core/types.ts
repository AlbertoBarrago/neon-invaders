export interface Vector2 {
  x: number;
  y: number;
}

export interface Bounds extends Vector2 {
  width: number;
  height: number;
}

export type GameState = "menu" | "playing" | "paused" | "gameOver";
export type EnemyKind = "grunt" | "tank" | "diver" | "boss";
export type PowerUpKind = "triple" | "laser" | "shield" | "slowMotion";
export type ProjectileOwner = "player" | "enemy";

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
}

