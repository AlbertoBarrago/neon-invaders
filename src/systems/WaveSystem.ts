import { ENEMY_BULLET_SPEED, GAME_HEIGHT, GAME_WIDTH } from "../core/config";
import { Enemy } from "../entities/Enemy";
import { Projectile } from "../entities/Projectile";

export class WaveSystem {
  public enemies: Enemy[] = [];
  public wave = 1;
  private age = 0;
  private fireCooldown = 1;
  private diverCooldown = 2.5;
  private enemyShotId = -1;

  public start(wave: number): void {
    this.wave = wave;
    this.age = 0;
    this.fireCooldown = 1.2;
    this.diverCooldown = Math.max(1.2, 3.8 - wave * 0.12);
    this.enemies = wave % 5 === 0 ? this.createBossWave(wave) : this.createFormation(wave);
  }

  public update(deltaTime: number, playerX: number): Projectile[] {
    this.age += deltaTime;
    this.fireCooldown -= deltaTime;
    this.diverCooldown -= deltaTime;
    const bullets: Projectile[] = [];
    const speedScale = 1 + (this.wave - 1) * 0.09;
    const drift = Math.sin(this.age * (1.15 + this.wave * 0.025)) * Math.min(86, 42 + this.wave * 3);
    const descent = this.age * (4.2 + this.wave * 0.65);

    for (const enemy of this.enemies) {
      if (!enemy.active) {
        continue;
      }
      if (enemy.kind === "boss") {
        enemy.x = GAME_WIDTH / 2 - enemy.width / 2 + Math.sin(this.age * 0.85) * 250;
        enemy.y = 82 + Math.sin(this.age * 1.7) * 18;
      } else if (enemy.mode === "formation") {
        enemy.x = enemy.formationX + drift + Math.sin(this.age * 2 + enemy.phase) * 8;
        enemy.y = enemy.formationY + descent + Math.sin(this.age * 1.4 + enemy.phase) * 5;
      } else {
        enemy.diveTime += deltaTime * speedScale;
        const progress = enemy.diveTime;
        enemy.y += (160 + progress * 90) * deltaTime * speedScale;
        enemy.x = enemy.diveOriginX + (enemy.diveTargetX - enemy.diveOriginX) * Math.min(1, progress / 1.45)
          + Math.sin(progress * 8) * 35;
        if (enemy.y > GAME_HEIGHT + 60) {
          enemy.y = enemy.formationY + descent;
          enemy.x = enemy.formationX + drift;
          enemy.mode = "formation";
          enemy.diveTime = 0;
        }
      }
    }

    if (this.diverCooldown <= 0) {
      const candidates = this.enemies.filter((enemy) => enemy.active && enemy.kind === "diver" && enemy.mode === "formation");
      const candidate = candidates[Math.floor(Math.random() * candidates.length)];
      if (candidate !== undefined) {
        candidate.mode = "diving";
        candidate.diveOriginX = candidate.x;
        candidate.diveTargetX = playerX;
        candidate.diveTime = 0;
      }
      this.diverCooldown = Math.max(1, 4.2 - this.wave * 0.15);
    }

    if (this.fireCooldown <= 0) {
      const boss = this.enemies.find((enemy) => enemy.active && enemy.kind === "boss");
      if (boss !== undefined) {
        bullets.push(...this.createBossPattern(boss, playerX));
        this.fireCooldown = Math.max(0.48, 1.05 - this.wave * 0.025);
      } else {
        const shooters = this.enemies.filter((enemy) => enemy.active && enemy.mode === "formation");
        const shooter = shooters[Math.floor(Math.random() * shooters.length)];
        if (shooter !== undefined) {
          const dx = playerX - (shooter.x + shooter.width / 2);
          const length = Math.max(1, Math.hypot(dx, GAME_HEIGHT - shooter.y));
          bullets.push(new Projectile(
            shooter.x + shooter.width / 2,
            shooter.y + shooter.height,
            (dx / length) * ENEMY_BULLET_SPEED * 0.42,
            (ENEMY_BULLET_SPEED * speedScale),
            "enemy",
            this.enemyShotId--,
            5,
            14,
          ));
        }
        this.fireCooldown = Math.max(0.22, 1.18 - this.wave * 0.075) * (0.78 + Math.random() * 0.45);
      }
    }

    return bullets;
  }

  public get isCleared(): boolean {
    return this.enemies.every((enemy) => !enemy.active);
  }

  private createFormation(wave: number): Enemy[] {
    const enemies: Enemy[] = [];
    const columns = Math.min(10, 7 + Math.floor(wave / 2));
    const rows = Math.min(5, 3 + Math.floor(wave / 3));
    const gapX = 68;
    const gapY = 54;
    const startX = GAME_WIDTH / 2 - ((columns - 1) * gapX) / 2 - 22;

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const roll = (row * columns + column + wave) % 10;
        const kind = wave >= 3 && roll === 0 ? "diver" : wave >= 2 && roll >= 7 ? "tank" : "grunt";
        enemies.push(new Enemy(kind, startX + column * gapX, 96 + row * gapY, row * 0.4 + column * 0.13, wave));
      }
    }
    return enemies;
  }

  private createBossWave(wave: number): Enemy[] {
    return [new Enemy("boss", GAME_WIDTH / 2 - 90, 90, 0, wave)];
  }

  private createBossPattern(boss: Enemy, playerX: number): Projectile[] {
    const bullets: Projectile[] = [];
    const originX = boss.x + boss.width / 2;
    const originY = boss.y + boss.height;
    if (Math.floor(this.age * 1.3) % 2 === 0) {
      for (const angle of [-0.65, -0.32, 0, 0.32, 0.65]) {
        bullets.push(new Projectile(
          originX,
          originY,
          Math.sin(angle) * ENEMY_BULLET_SPEED * 1.35,
          Math.cos(angle) * ENEMY_BULLET_SPEED * 1.35,
          "enemy",
          this.enemyShotId--,
          7,
          18,
        ));
      }
    } else {
      const dx = playerX - originX;
      const length = Math.max(1, Math.hypot(dx, GAME_HEIGHT - originY));
      for (const spread of [-55, 0, 55]) {
        bullets.push(new Projectile(
          originX + spread * 0.5,
          originY,
          (dx / length) * ENEMY_BULLET_SPEED * 1.25 + spread,
          ENEMY_BULLET_SPEED * 1.18,
          "enemy",
          this.enemyShotId--,
          7,
          18,
        ));
      }
    }
    return bullets;
  }
}

