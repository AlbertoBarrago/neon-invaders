import {
  GAME_HEIGHT,
  GAME_WIDTH,
  PLAYER_BULLET_SPEED,
  PLAYER_FIRE_INTERVAL,
  PLAYER_SPEED,
  POWER_UP_DURATION,
} from "../core/config";
import type { Bounds, PowerUpKind } from "../core/types";
import { Projectile } from "./Projectile";

export class Player implements Bounds {
  public x = GAME_WIDTH / 2 - 24;
  public y = GAME_HEIGHT - 78;
  public readonly width = 48;
  public readonly height = 30;
  public lives = 3;
  public invulnerableFor = 0;
  public activePowerUp: PowerUpKind | null = null;
  public powerUpRemaining = 0;
  private fireCooldown = 0;

  public update(deltaTime: number, direction: number): void {
    this.x = Math.max(20, Math.min(GAME_WIDTH - this.width - 20, this.x + direction * PLAYER_SPEED * deltaTime));
    this.fireCooldown = Math.max(0, this.fireCooldown - deltaTime);
    this.invulnerableFor = Math.max(0, this.invulnerableFor - deltaTime);

    if (this.activePowerUp !== null) {
      this.powerUpRemaining = Math.max(0, this.powerUpRemaining - deltaTime);
      if (this.powerUpRemaining === 0) {
        this.activePowerUp = null;
      }
    }
  }

  public shoot(shotId: number): Projectile[] {
    if (this.fireCooldown > 0) {
      return [];
    }

    const centerX = this.x + this.width / 2;
    if (this.activePowerUp === "laser") {
      this.fireCooldown = 0.34;
      return [new Projectile(centerX - 4, this.y - 310, 0, 0, "player", shotId, 8, 320, 2, true, 0.11)];
    }

    this.fireCooldown = PLAYER_FIRE_INTERVAL;
    const bullets = [
      new Projectile(centerX - 2, this.y - 12, 0, -PLAYER_BULLET_SPEED, "player", shotId),
    ];

    if (this.activePowerUp === "triple") {
      bullets.push(
        new Projectile(centerX - 8, this.y - 7, -150, -PLAYER_BULLET_SPEED, "player", shotId),
        new Projectile(centerX + 4, this.y - 7, 150, -PLAYER_BULLET_SPEED, "player", shotId),
      );
    }
    return bullets;
  }

  public applyPowerUp(kind: PowerUpKind): void {
    this.activePowerUp = kind;
    this.powerUpRemaining = POWER_UP_DURATION[kind] ?? 5;
  }

  public takeHit(): boolean {
    if (this.invulnerableFor > 0) {
      return false;
    }
    if (this.activePowerUp === "shield") {
      this.activePowerUp = null;
      this.powerUpRemaining = 0;
      this.invulnerableFor = 1;
      return false;
    }
    this.lives -= 1;
    this.invulnerableFor = 1.6;
    return true;
  }

  public reset(): void {
    this.x = GAME_WIDTH / 2 - this.width / 2;
    this.lives = 3;
    this.invulnerableFor = 0;
    this.activePowerUp = null;
    this.powerUpRemaining = 0;
    this.fireCooldown = 0;
  }
}
