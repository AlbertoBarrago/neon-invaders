import type { PowerUpKind } from "./types";

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 720;
export const INVASION_LINE_Y = GAME_HEIGHT - 24;

export const PLAYER_SPEED = 480;
export const PLAYER_FIRE_INTERVAL = 0.18;
export const PLAYER_BULLET_SPEED = 760;
export const ENEMY_BULLET_SPEED = 240;

export const COMBO_WINDOW = 3;
export const MAX_LIVES = 5;
export const NUKE_DAMAGE = 4;
export const POWER_UP_DROP_CHANCE = 0.1;
export const POWER_UP_DURATION: Readonly<Record<string, number>> = {
  triple: 9,
  laser: 7,
  shield: 8,
  slowMotion: 5,
};
export const POWER_UP_WEIGHTS: Readonly<Record<PowerUpKind, number>> = {
  triple: 3,
  laser: 3,
  shield: 3,
  slowMotion: 3,
  extraLife: 1,
  nuke: 2,
};
