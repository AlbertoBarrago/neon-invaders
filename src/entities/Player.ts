import {
  GAME_HEIGHT,
  GAME_WIDTH,
  MAX_LIVES,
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

  public update(deltaTime: number, horizontalDirection: number, verticalDirection: number): void {
    const directionLength = Math.hypot(horizontalDirection, verticalDirection);
    const velocityScale = directionLength > 1 ? 1 / directionLength : 1;
    const velocityX = horizontalDirection * velocityScale;
    const velocityY = verticalDirection * velocityScale;
    this.x = Math.max(20, Math.min(
      GAME_WIDTH - this.width - 20,
      this.x + velocityX * PLAYER_SPEED * deltaTime,
    ));
    this.y = Math.max(82, Math.min(
      GAME_HEIGHT - this.height - 20,
      this.y + velocityY * PLAYER_SPEED * deltaTime,
    ));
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
      this.fireCooldown = 0.1;
      return [new Projectile(centerX - 4, 0, 0, 0, "player", shotId, 8, this.y, 2, true, 0.12)];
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

  public gainLife(): void {
    this.lives = Math.min(MAX_LIVES, this.lives + 1);
  }

  public takeHit(): boolean {
    if (this.invulnerableFor > 0) {
      return false;
    }
    if (this.activePowerUp === "shield") {
      this.invulnerableFor = 0.18;
      return false;
    }
    this.lives -= 1;
    this.invulnerableFor = 1.6;
    return true;
  }

  public reset(): void {
    this.x = GAME_WIDTH / 2 - this.width / 2;
    this.y = GAME_HEIGHT - 78;
    this.lives = 3;
    this.invulnerableFor = 0;
    this.activePowerUp = null;
    this.powerUpRemaining = 0;
    this.fireCooldown = 0;
  }
}
