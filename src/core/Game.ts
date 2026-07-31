import { Audio } from "../audio/Audio";
import {
  COMBO_WINDOW,
  GAME_HEIGHT,
  GAME_WIDTH,
  INVASION_LINE_Y,
  NUKE_DAMAGE,
  POWER_UP_DROP_CHANCE,
  POWER_UP_DURATION,
  POWER_UP_WEIGHTS,
} from "./config";
import type { GameSnapshot, GameState, PowerUpKind } from "./types";
import { FloatingText } from "../entities/FloatingText";
import { Particle } from "../entities/Particle";
import { Player } from "../entities/Player";
import { PowerUp } from "../entities/PowerUp";
import { Projectile } from "../entities/Projectile";
import { Starfield } from "../entities/Starfield";
import { Input } from "../input/Input";
import { TouchInput } from "../input/TouchInput";
import { Leaderboard } from "../leaderboard/Leaderboard";
import { Renderer } from "../rendering/Renderer";
import { overlaps } from "../systems/CollisionSystem";
import { WaveSystem } from "../systems/WaveSystem";

interface ShotState {
  remaining: number;
  hit: boolean;
}

const HIGH_SCORE_KEY = "neon-invaders-high-score";

function pickPowerUpKind(): PowerUpKind {
  const entries = Object.entries(POWER_UP_WEIGHTS) as [PowerUpKind, number][];
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = Math.random() * total;
  for (const [kind, weight] of entries) {
    if (roll < weight) return kind;
    roll -= weight;
  }
  return "triple";
}

export class Game {
  private readonly input = new Input();
  private readonly touch: TouchInput;
  private readonly audio = new Audio();
  private readonly renderer: Renderer;
  private readonly player = new Player();
  private readonly starfield = new Starfield();
  private readonly waves = new WaveSystem();
  private readonly leaderboard = new Leaderboard();
  private projectiles: Projectile[] = [];
  private powerUps: PowerUp[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private readonly shots = new Map<number, ShotState>();
  private state: GameState = "menu";
  private score = 0;
  private highScore = this.loadHighScore();
  private combo = 0;
  private comboRemaining = 0;
  private transitionAge = 0;
  private hitStopRemaining = 0;
  private shake = 0;
  private nextShotId = 1;
  private waveClearDelay = 0;
  private pendingInitials = "";

  public constructor(canvas: HTMLCanvasElement, touch: TouchInput) {
    this.touch = touch;
    this.renderer = new Renderer(canvas);
    this.waves.start(1);
  }

  public update(deltaTime: number): void {
    try {
      this.updateFrame(deltaTime);
    } finally {
      this.input.endFrame();
      this.touch.endFrame();
    }
  }

  private updateFrame(deltaTime: number): void {
    this.transitionAge += deltaTime;
    this.shake = Math.max(0, this.shake - deltaTime * 38);
    this.handleStateInput();
    this.audio.updateMusic(this.state === "playing");
    this.starfield.update(this.state === "playing" ? deltaTime : deltaTime * 0.25);

    if (this.state !== "playing") {
      this.updateParticles(deltaTime * 0.4);
      this.updateFloatingTexts(deltaTime * 0.4);
      return;
    }
    if (this.hitStopRemaining > 0) {
      this.hitStopRemaining = Math.max(0, this.hitStopRemaining - deltaTime);
      return;
    }

    const worldDelta = this.player.activePowerUp === "slowMotion" ? deltaTime * 0.42 : deltaTime;
    const horizontalAxis = Math.max(-1, Math.min(1, this.input.horizontalAxis + this.touch.horizontalAxis));
    const verticalAxis = Math.max(-1, Math.min(1, this.input.verticalAxis + this.touch.verticalAxis));
    this.player.update(deltaTime, horizontalAxis, verticalAxis);
    this.spawnEngineTrail();
    this.updateCombo(deltaTime);

    if (this.input.isHeld("Space") || this.touch.isFiring) {
      this.fire();
    }

    this.projectiles.push(...this.waves.update(worldDelta, this.player.x + this.player.width / 2));
    for (const projectile of this.projectiles) projectile.update(worldDelta);
    for (const powerUp of this.powerUps) powerUp.update(worldDelta);
    this.updateParticles(deltaTime);
    this.updateFloatingTexts(deltaTime);
    this.resolveCollisions();
    this.removeExpiredEntities();

    if (this.waves.enemies.some((enemy) => enemy.active && enemy.y + enemy.height >= INVASION_LINE_Y)) {
      this.finishGame();
      return;
    }

    if (this.waves.isCleared) {
      this.waveClearDelay += deltaTime;
      if (this.waveClearDelay >= 0.85) {
        this.waveClearDelay = 0;
        this.waves.start(this.waves.wave + 1);
        this.shake = 7;
      }
    } else {
      this.waveClearDelay = 0;
    }
  }

  public render(): void {
    const boss = this.waves.enemies.find((enemy) => enemy.active && enemy.kind === "boss");
    const snapshot: GameSnapshot = {
      state: this.state,
      score: this.score,
      highScore: this.highScore,
      wave: this.waves.wave,
      combo: this.combo,
      comboMultiplier: this.comboMultiplier,
      comboRatio: this.comboRemaining / COMBO_WINDOW,
      lives: this.player.lives,
      activePowerUp: this.player.activePowerUp,
      powerUpRatio: this.player.activePowerUp === null
        ? 0
        : this.player.powerUpRemaining / (POWER_UP_DURATION[this.player.activePowerUp] ?? 5),
      bossHealth: boss?.health ?? null,
      bossMaxHealth: boss?.maxHealth ?? null,
      transitionAge: this.transitionAge,
      leaderboard: this.leaderboard.scores,
      pendingInitials: this.pendingInitials,
      musicEnabled: this.audio.isMusicEnabled,
    };
    this.renderer.render(
      snapshot,
      this.player,
      this.waves.enemies,
      this.projectiles,
      this.powerUps,
      this.particles,
      this.floatingTexts,
      this.starfield,
      this.shake,
    );
  }

  private handleStateInput(): void {
    if (this.state !== "nameEntry" && (this.input.consume("KeyM") || this.touch.consume("music"))) {
      const musicEnabled = this.audio.toggleMusic();
      if (musicEnabled) {
        void this.audio.unlock();
      }
    }

    if (this.state === "nameEntry") {
      this.handleNameEntryInput();
      return;
    }

    const confirm = this.input.consume("Space") || this.input.consume("Enter") || this.touch.consume("confirm");
    const pause = this.input.consume("Escape") || this.touch.consume("pause");

    if ((this.state === "menu" || this.state === "gameOver") && confirm) {
      void this.audio.unlock();
      this.startGame();
      return;
    }
    if (this.state === "playing" && pause) {
      this.setState("paused");
      return;
    }
    if (this.state === "paused" && pause) {
      this.setState("playing");
    }
  }

  private startGame(): void {
    this.input.setTextCapture(false);
    this.touch.setNameEntry(false);
    this.pendingInitials = "";
    this.score = 0;
    this.combo = 0;
    this.comboRemaining = 0;
    this.projectiles = [];
    this.powerUps = [];
    this.particles = [];
    this.floatingTexts = [];
    this.shots.clear();
    this.player.reset();
    this.waves.start(1);
    this.waveClearDelay = 0;
    this.setState("playing");
  }

  private fire(): void {
    const shotId = this.nextShotId++;
    const bullets = this.player.shoot(shotId);
    if (bullets.length === 0) {
      return;
    }
    this.shots.set(shotId, { remaining: bullets.length, hit: false });
    this.projectiles.push(...bullets);
    this.audio.shoot(this.player.activePowerUp === "laser");
  }

  private resolveCollisions(): void {
    for (const projectile of this.projectiles) {
      if (!projectile.active) continue;
      if (projectile.owner === "player") {
        for (const enemy of this.waves.enemies) {
          if (!enemy.active || !overlaps(projectile, enemy)) continue;
          projectile.hit = true;
          const shot = this.shots.get(projectile.shotId);
          if (shot !== undefined) shot.hit = true;
          const killed = enemy.damage(projectile.damage);
          this.spawnImpact(projectile.x, projectile.y, enemy.kind === "boss" ? "#ff336d" : "#52eaff");
          if (killed) this.killEnemy(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.scoreValue, enemy.kind === "boss");
          if (!projectile.piercing) {
            projectile.active = false;
            break;
          }
        }
      } else if (overlaps(projectile, this.player)) {
        projectile.active = false;
        this.hitPlayer();
      }
    }

    for (const enemy of this.waves.enemies) {
      if (enemy.active && overlaps(enemy, this.player)) {
        enemy.active = false;
        this.spawnExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, "#ff336d", 24);
        this.hitPlayer();
      }
    }

    for (const powerUp of this.powerUps) {
      if (powerUp.active && overlaps(powerUp, this.player)) {
        powerUp.active = false;
        this.collectPowerUp(powerUp);
      }
    }
  }

  private collectPowerUp(powerUp: PowerUp): void {
    this.audio.powerUp();
    this.spawnExplosion(powerUp.x + 12, powerUp.y + 12, "#7dff88", 14);
    this.shake = Math.max(this.shake, 4);

    if (powerUp.kind === "extraLife") {
      this.player.gainLife();
      this.spawnPopupText(powerUp.x + 12, powerUp.y, "+1 LIFE", "#7dff88");
      return;
    }
    if (powerUp.kind === "nuke") {
      this.spawnPopupText(powerUp.x + 12, powerUp.y, "NUKE!", "#ffcf4a");
      this.triggerNuke();
      return;
    }
    this.player.applyPowerUp(powerUp.kind);
  }

  private triggerNuke(): void {
    for (const enemy of this.waves.enemies) {
      if (!enemy.active) continue;
      const killed = enemy.damage(NUKE_DAMAGE);
      this.spawnImpact(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, "#ffcf4a");
      if (killed) {
        this.killEnemy(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.scoreValue, enemy.kind === "boss");
      }
    }
    this.audio.explosion(true);
    this.shake = Math.max(this.shake, 22);
  }

  private killEnemy(x: number, y: number, baseScore: number, isBoss: boolean): void {
    this.combo += 1;
    this.comboRemaining = COMBO_WINDOW;
    this.score += baseScore * this.comboMultiplier;
    this.highScore = Math.max(this.highScore, this.score);
    this.hitStopRemaining = isBoss ? 0.075 : 0.042;
    this.shake = Math.max(this.shake, isBoss ? 24 : 11);
    this.spawnExplosion(x, y, isBoss ? "#ff336d" : "#52eaff", isBoss ? 70 : 24);
    this.audio.explosion(isBoss);
    if (this.combo % 5 === 0) this.audio.comboMilestone();

    if (Math.random() < POWER_UP_DROP_CHANCE || isBoss) {
      this.powerUps.push(new PowerUp(x - 12, y - 12, pickPowerUpKind()));
    }
  }

  private hitPlayer(): void {
    const hadShield = this.player.activePowerUp === "shield";
    const wasProtected = hadShield || this.player.invulnerableFor > 0;
    const lostLife = this.player.takeHit();
    if (lostLife) {
      this.combo = 0;
      this.comboRemaining = 0;
    }
    this.shake = Math.max(this.shake, wasProtected ? 8 : 18);
    this.hitStopRemaining = wasProtected ? 0.035 : 0.065;
    this.spawnExplosion(
      this.player.x + this.player.width / 2,
      this.player.y + this.player.height / 2,
      wasProtected ? "#7dff88" : "#ff336d",
      wasProtected ? 18 : 38,
    );
    if (lostLife) this.audio.playerHit();
    if (this.player.lives <= 0) this.finishGame();
  }

  private removeExpiredEntities(): void {
    for (const projectile of this.projectiles) {
      const outside = projectile.y + projectile.height < -20 || projectile.y > GAME_HEIGHT + 20
        || projectile.x + projectile.width < -20 || projectile.x > GAME_WIDTH + 20;
      if (outside) projectile.active = false;
      if (!projectile.active && projectile.owner === "player") this.resolveShot(projectile);
    }
    this.projectiles = this.projectiles.filter((projectile) => projectile.active);
    this.powerUps = this.powerUps.filter((powerUp) => powerUp.active && powerUp.y < GAME_HEIGHT + 30);
    this.particles = this.particles.filter((particle) => particle.life > 0);
  }

  private resolveShot(projectile: Projectile): void {
    const shot = this.shots.get(projectile.shotId);
    if (shot === undefined) return;
    shot.remaining -= 1;
    shot.hit ||= projectile.hit;
    if (shot.remaining <= 0) {
      if (!shot.hit) {
        this.combo = 0;
        this.comboRemaining = 0;
      }
      this.shots.delete(projectile.shotId);
    }
  }

  private updateCombo(deltaTime: number): void {
    if (this.combo <= 0) return;
    this.comboRemaining = Math.max(0, this.comboRemaining - deltaTime);
    if (this.comboRemaining === 0) this.combo = 0;
  }

  private updateParticles(deltaTime: number): void {
    for (const particle of this.particles) particle.update(deltaTime);
    this.particles = this.particles.filter((particle) => particle.life > 0);
  }

  private updateFloatingTexts(deltaTime: number): void {
    for (const text of this.floatingTexts) text.update(deltaTime);
    this.floatingTexts = this.floatingTexts.filter((text) => text.life > 0);
  }

  private spawnPopupText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push(new FloatingText(x, y, text, color));
  }

  private spawnEngineTrail(): void {
    if (Math.random() > 0.72) return;
    this.particles.push(new Particle(
      { x: this.player.x + this.player.width / 2 + (Math.random() - 0.5) * 14, y: this.player.y + this.player.height },
      { x: (Math.random() - 0.5) * 18, y: 65 + Math.random() * 45 },
      0.24 + Math.random() * 0.18,
      2 + Math.random() * 2,
      Math.random() > 0.45 ? "#52eaff" : "#ff4fd8",
      0.93,
    ));
  }

  private spawnImpact(x: number, y: number, color: string): void {
    this.spawnExplosion(x, y, color, 6);
  }

  private spawnExplosion(x: number, y: number, color: string, count: number): void {
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * (count > 30 ? 320 : 190);
      this.particles.push(new Particle(
        { x, y },
        { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
        0.24 + Math.random() * 0.55,
        1.5 + Math.random() * 4,
        Math.random() > 0.25 ? color : "#ffffff",
      ));
    }
  }

  private finishGame(): void {
    if (this.state === "gameOver" || this.state === "nameEntry") return;
    this.highScore = Math.max(this.highScore, this.score);
    this.saveHighScore();
    if (this.leaderboard.qualifies(this.score)) {
      this.pendingInitials = "";
      this.input.setTextCapture(true);
      this.touch.setNameEntry(true);
      this.setState("nameEntry");
    } else {
      this.setState("gameOver");
    }
    this.shake = 25;
  }

  private handleNameEntryInput(): void {
    const touchInitials = this.touch.consumeInitials();
    if (touchInitials !== null) {
      this.pendingInitials = touchInitials;
    }

    let character = this.input.consumeText();
    while (character !== null) {
      if (this.pendingInitials.length < 3) {
        this.pendingInitials += character;
      }
      character = this.input.consumeText();
    }

    if (this.input.consume("Backspace")) {
      this.pendingInitials = this.pendingInitials.slice(0, -1);
    }
    this.touch.updateInitials(this.pendingInitials);
    const submitted = this.input.consume("Enter") || this.touch.consume("submitInitials");
    if (this.pendingInitials.length === 3 && submitted) {
      this.leaderboard.add(this.pendingInitials, this.score, this.waves.wave);
      this.input.setTextCapture(false);
      this.touch.setNameEntry(false);
      this.setState("gameOver");
    }
  }

  private setState(state: GameState): void {
    this.state = state;
    this.transitionAge = 0;
  }

  private get comboMultiplier(): number {
    return Math.min(8, 1 + Math.floor(this.combo / 5));
  }

  private loadHighScore(): number {
    try {
      const value = Number.parseInt(localStorage.getItem(HIGH_SCORE_KEY) ?? "0", 10);
      return Number.isFinite(value) ? Math.max(0, value) : 0;
    } catch {
      return 0;
    }
  }

  private saveHighScore(): void {
    try {
      localStorage.setItem(HIGH_SCORE_KEY, this.highScore.toString());
    } catch {
      // Persistence is optional when storage is restricted.
    }
  }
}
