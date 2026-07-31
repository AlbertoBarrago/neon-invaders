import { GAME_HEIGHT, GAME_WIDTH } from "../core/config";
import type { EnemyKind, GameSnapshot, LeaderboardEntry, PowerUpKind } from "../core/types";
import type { Enemy } from "../entities/Enemy";
import type { FloatingText } from "../entities/FloatingText";
import type { Particle } from "../entities/Particle";
import type { Player } from "../entities/Player";
import type { PowerUp } from "../entities/PowerUp";
import type { Projectile } from "../entities/Projectile";
import type { Starfield } from "../entities/Starfield";

const COLORS: Readonly<Record<EnemyKind | PowerUpKind, string>> = {
  grunt: "#52eaff",
  tank: "#ff4fd8",
  diver: "#ffb32e",
  boss: "#ff336d",
  triple: "#52eaff",
  laser: "#ff4fd8",
  shield: "#7dff88",
  slowMotion: "#b48cff",
  extraLife: "#7dff88",
  nuke: "#ffcf4a",
};

const POWER_LABELS: Readonly<Record<PowerUpKind, string>> = {
  triple: "III",
  laser: "L",
  shield: "S",
  slowMotion: "T",
  extraLife: "1UP",
  nuke: "N",
};

export class Renderer {
  private readonly context: CanvasRenderingContext2D;
  private displayedScore = 0;

  public constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d");
    if (context === null) {
      throw new Error("Canvas 2D rendering is not supported.");
    }
    this.context = context;
    this.resize();
    window.addEventListener("resize", this.resize);
  }

  public render(
    snapshot: GameSnapshot,
    player: Player,
    enemies: readonly Enemy[],
    projectiles: readonly Projectile[],
    powerUps: readonly PowerUp[],
    particles: readonly Particle[],
    floatingTexts: readonly FloatingText[],
    starfield: Starfield,
    shake: number,
  ): void {
    const context = this.context;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.drawBackground(starfield);

    context.save();
    if (shake > 0) {
      context.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }
    this.drawGrid();
    for (const powerUp of powerUps) this.drawPowerUp(powerUp);
    for (const enemy of enemies) if (enemy.active) this.drawEnemy(enemy);
    for (const projectile of projectiles) if (projectile.active) this.drawProjectile(projectile);
    for (const particle of particles) this.drawParticle(particle);
    for (const text of floatingTexts) this.drawFloatingText(text);
    this.drawPlayer(player);
    context.restore();

    this.drawHud(snapshot);
    this.drawOverlay(snapshot);
    this.drawMusicStatus(snapshot.musicEnabled);
    this.drawScanlines();
  }

  private readonly resize = (): void => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(GAME_WIDTH * ratio);
    this.canvas.height = Math.round(GAME_HEIGHT * ratio);
  };

  private drawBackground(starfield: Starfield): void {
    const gradient = this.context.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    gradient.addColorStop(0, "#040316");
    gradient.addColorStop(0.68, "#0b0520");
    gradient.addColorStop(1, "#170527");
    this.context.fillStyle = gradient;
    this.context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    for (const star of starfield.stars) {
      this.context.fillStyle = `hsla(${star.hue} 100% 80% / ${star.alpha})`;
      this.context.fillRect(star.x, star.y, star.size, star.size * 1.8);
    }
  }

  private drawGrid(): void {
    const context = this.context;
    context.save();
    context.strokeStyle = "rgb(255 54 209 / 0.13)";
    context.lineWidth = 1;
    const horizon = GAME_HEIGHT - 110;
    for (let y = horizon; y < GAME_HEIGHT; y += 18) {
      const perspective = (y - horizon) / (GAME_HEIGHT - horizon);
      context.globalAlpha = perspective * 0.75;
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(GAME_WIDTH, y);
      context.stroke();
    }
    context.globalAlpha = 0.38;
    for (let x = -GAME_WIDTH; x < GAME_WIDTH * 2; x += 80) {
      context.beginPath();
      context.moveTo(GAME_WIDTH / 2, horizon);
      context.lineTo(x, GAME_HEIGHT);
      context.stroke();
    }
    context.restore();
  }

  private drawPlayer(player: Player): void {
    if (player.invulnerableFor > 0 && Math.floor(player.invulnerableFor * 12) % 2 === 0) {
      return;
    }
    const context = this.context;
    const centerX = player.x + player.width / 2;
    context.save();
    context.shadowBlur = 18;
    context.shadowColor = "#52eaff";
    context.fillStyle = "#dffcff";
    context.beginPath();
    context.moveTo(centerX, player.y);
    context.lineTo(player.x + player.width, player.y + player.height);
    context.lineTo(centerX + 8, player.y + player.height - 5);
    context.lineTo(centerX, player.y + player.height - 13);
    context.lineTo(centerX - 8, player.y + player.height - 5);
    context.lineTo(player.x, player.y + player.height);
    context.closePath();
    context.fill();
    context.fillStyle = "#ff4fd8";
    context.fillRect(centerX - 7, player.y + 11, 14, 8);
    context.fillStyle = "#52eaff";
    context.fillRect(centerX - 9, player.y + player.height, 5, 10 + Math.random() * 8);
    context.fillRect(centerX + 4, player.y + player.height, 5, 10 + Math.random() * 8);
    if (player.activePowerUp === "shield") {
      context.strokeStyle = "#7dff88";
      context.lineWidth = 2;
      context.globalAlpha = 0.65 + Math.sin(performance.now() * 0.006) * 0.2;
      context.beginPath();
      context.arc(centerX, player.y + 15, 40, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();
  }

  private drawEnemy(enemy: Enemy): void {
    const context = this.context;
    const color = COLORS[enemy.kind];
    const centerX = enemy.x + enemy.width / 2;
    const centerY = enemy.y + enemy.height / 2;
    const healthRatio = enemy.health / enemy.maxHealth;
    context.save();
    context.translate(centerX, centerY);
    context.shadowColor = color;
    context.shadowBlur = enemy.kind === "boss" ? 28 : 14;
    context.strokeStyle = color;
    context.fillStyle = `${color}${enemy.kind === "tank" ? "38" : "24"}`;
    context.lineWidth = enemy.kind === "boss" ? 3 : 2;
    context.beginPath();
    if (enemy.kind === "diver") {
      context.moveTo(0, enemy.height / 2);
      context.lineTo(-enemy.width / 2, -enemy.height / 2);
      context.lineTo(0, -enemy.height / 4);
      context.lineTo(enemy.width / 2, -enemy.height / 2);
    } else {
      context.moveTo(-enemy.width / 2, enemy.height / 3);
      context.lineTo(-enemy.width / 2 + 8, -enemy.height / 2);
      context.lineTo(0, -enemy.height / 3);
      context.lineTo(enemy.width / 2 - 8, -enemy.height / 2);
      context.lineTo(enemy.width / 2, enemy.height / 3);
      context.lineTo(enemy.width / 3, enemy.height / 2);
      context.lineTo(-enemy.width / 3, enemy.height / 2);
    }
    context.closePath();
    context.fill();
    context.stroke();
    context.fillStyle = healthRatio < 0.5 ? "#ff335e" : "#f1fdff";
    const eyeWidth = enemy.kind === "boss" ? 24 : 6;
    context.fillRect(-enemy.width * 0.24, -2, eyeWidth, 5);
    context.fillRect(enemy.width * 0.24 - eyeWidth, -2, eyeWidth, 5);
    if (enemy.kind === "tank" && healthRatio < 1) {
      context.strokeStyle = "#fff";
      context.globalAlpha = 0.75;
      context.beginPath();
      context.moveTo(-8, -enemy.height / 2);
      context.lineTo(2, -4);
      context.lineTo(-3, 5);
      context.lineTo(9, enemy.height / 2);
      context.stroke();
    }
    context.restore();
  }

  private drawProjectile(projectile: Projectile): void {
    const context = this.context;
    const color = projectile.owner === "player" ? "#8df8ff" : "#ff3f94";
    context.save();
    context.shadowColor = color;
    context.shadowBlur = projectile.piercing ? 24 : 12;
    context.fillStyle = color;
    context.globalAlpha = projectile.piercing ? 0.72 : 1;
    context.fillRect(projectile.x, projectile.y, projectile.width, projectile.height);
    context.restore();
  }

  private drawPowerUp(powerUp: PowerUp): void {
    const context = this.context;
    const color = COLORS[powerUp.kind];
    context.save();
    context.translate(powerUp.x + 12, powerUp.y + 12);
    context.rotate(powerUp.age * 1.8);
    context.shadowColor = color;
    context.shadowBlur = 20;
    context.strokeStyle = color;
    context.fillStyle = `${color}33`;
    context.lineWidth = 2;
    context.fillRect(-11, -11, 22, 22);
    context.strokeRect(-11, -11, 22, 22);
    context.rotate(-powerUp.age * 1.8);
    context.fillStyle = "#fff";
    context.font = "700 13px monospace";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(POWER_LABELS[powerUp.kind], 0, 1);
    context.restore();
  }

  private drawParticle(particle: Particle): void {
    const alpha = Math.max(0, particle.life / particle.maxLife);
    this.context.save();
    this.context.globalAlpha = alpha;
    this.context.shadowColor = particle.color;
    this.context.shadowBlur = 8;
    this.context.fillStyle = particle.color;
    this.context.fillRect(particle.position.x, particle.position.y, particle.size, particle.size);
    this.context.restore();
  }

  private drawFloatingText(text: FloatingText): void {
    const alpha = Math.max(0, text.life / text.maxLife);
    const context = this.context;
    context.save();
    context.globalAlpha = alpha;
    context.fillStyle = text.color;
    context.font = "700 15px monospace";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.shadowColor = text.color;
    context.shadowBlur = 10;
    context.fillText(text.text, text.x, text.y);
    context.restore();
  }

  private drawHud(snapshot: GameSnapshot): void {
    const context = this.context;
    this.displayedScore += (snapshot.score - this.displayedScore) * 0.12;
    context.save();
    context.fillStyle = "#dffcff";
    context.font = "600 16px monospace";
    context.textBaseline = "top";
    context.fillText(`SCORE ${Math.round(this.displayedScore).toString().padStart(7, "0")}`, 28, 24);
    context.textAlign = "center";
    context.fillStyle = "#ff78df";
    context.fillText(`WAVE ${snapshot.wave.toString().padStart(2, "0")}`, GAME_WIDTH / 2, 24);
    context.textAlign = "right";
    context.fillStyle = "#9ba9cb";
    context.fillText(`HI ${snapshot.highScore.toString().padStart(7, "0")}`, GAME_WIDTH - 28, 24);

    context.textAlign = "left";
    context.fillStyle = "#52eaff";
    context.fillText(`LIVES ${"◆".repeat(Math.max(0, snapshot.lives))}`, 28, 51);
    if (snapshot.combo > 1) {
      context.fillStyle = "rgb(255 255 255 / 0.1)";
      context.fillRect(GAME_WIDTH / 2 - 100, 52, 200, 5);
      context.fillStyle = "#ff4fd8";
      context.fillRect(GAME_WIDTH / 2 - 100, 52, 200 * snapshot.comboRatio, 5);
      context.textAlign = "center";
      context.fillStyle = "#fff";
      context.font = "700 14px monospace";
      context.fillText(`${snapshot.combo} HIT  ×${snapshot.comboMultiplier}`, GAME_WIDTH / 2, 62);
    }
    if (snapshot.activePowerUp !== null) {
      context.textAlign = "right";
      context.fillStyle = COLORS[snapshot.activePowerUp];
      context.fillText(snapshot.activePowerUp.replace(/([A-Z])/g, " $1").toUpperCase(), GAME_WIDTH - 28, 51);
      context.globalAlpha = 0.25;
      context.fillRect(GAME_WIDTH - 148, 73, 120, 4);
      context.globalAlpha = 1;
      context.fillRect(GAME_WIDTH - 148, 73, 120 * Math.min(1, snapshot.powerUpRatio), 4);
    }
    if (snapshot.bossHealth !== null && snapshot.bossMaxHealth !== null) {
      context.fillStyle = "rgb(255 255 255 / 0.12)";
      context.fillRect(210, 87, 540, 10);
      const ratio = snapshot.bossHealth / snapshot.bossMaxHealth;
      const gradient = context.createLinearGradient(210, 0, 750, 0);
      gradient.addColorStop(0, "#ff4fd8");
      gradient.addColorStop(1, "#ff335e");
      context.fillStyle = gradient;
      context.shadowColor = "#ff335e";
      context.shadowBlur = 12;
      context.fillRect(210, 87, 540 * ratio, 10);
      context.textAlign = "center";
      context.fillStyle = "#fff";
      context.font = "700 12px monospace";
      context.fillText("OVERSEER", GAME_WIDTH / 2, 104);
    }
    context.restore();
  }

  private drawOverlay(snapshot: GameSnapshot): void {
    if (snapshot.state === "playing") {
      return;
    }
    const context = this.context;
    const alpha = Math.min(1, snapshot.transitionAge * 3.5);
    context.save();
    context.globalAlpha = alpha;
    context.fillStyle = "rgb(2 1 12 / 0.72)";
    context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    context.textAlign = "center";
    context.textBaseline = "middle";
    if (snapshot.state === "menu") {
      this.drawTitle("NEON INVADERS", 210, 62);
      context.fillStyle = "#ff4fd8";
      context.font = "600 16px monospace";
      context.fillText("ENDLESS SYNTHWAVE DEFENSE", GAME_WIDTH / 2, 270);
      if (snapshot.leaderboard.length > 0) {
        this.drawLeaderboard(snapshot.leaderboard, 330, 5);
      }
      this.drawPulsingAction("PRESS SPACE OR ENTER", snapshot.leaderboard.length > 0 ? 520 : 380, alpha);
    } else if (snapshot.state === "paused") {
      this.drawTitle("PAUSED", 292, 62);
      this.drawPulsingAction("ESC TO RESUME", 402, alpha);
    } else if (snapshot.state === "nameEntry") {
      this.drawNameEntry(snapshot, alpha);
    } else {
      this.drawGameOver(snapshot, alpha);
    }
    context.restore();
  }

  private drawTitle(title: string, y: number, size: number): void {
    const context = this.context;
    context.shadowColor = "#52eaff";
    context.shadowBlur = 26;
    context.fillStyle = "#eefeff";
    context.font = `700 ${size}px monospace`;
    context.fillText(title, GAME_WIDTH / 2, y);
    context.shadowBlur = 0;
  }

  private drawNameEntry(snapshot: GameSnapshot, alpha: number): void {
    const context = this.context;
    this.drawTitle("NEW HIGH SCORE", 220, 50);
    context.fillStyle = "#ff4fd8";
    context.font = "600 19px monospace";
    context.fillText(
      `${snapshot.score.toString().padStart(7, "0")}  ·  WAVE ${snapshot.wave.toString().padStart(2, "0")}`,
      GAME_WIDTH / 2,
      290,
    );

    const characters = snapshot.pendingInitials.padEnd(3, " ").split("");
    for (let index = 0; index < 3; index += 1) {
      const x = GAME_WIDTH / 2 - 88 + index * 64;
      const isActive = index === snapshot.pendingInitials.length;
      context.strokeStyle = isActive ? "#52eaff" : "rgb(255 79 216 / 0.65)";
      context.lineWidth = isActive ? 3 : 2;
      context.shadowColor = isActive ? "#52eaff" : "#ff4fd8";
      context.shadowBlur = isActive ? 16 : 8;
      context.strokeRect(x, 342, 48, 58);
      context.fillStyle = "#fff";
      context.font = "700 32px monospace";
      context.fillText(characters[index] ?? "", x + 24, 372);
    }
    context.shadowBlur = 0;
    context.fillStyle = "#aef7ff";
    context.font = "400 14px monospace";
    context.fillText("TYPE 3 INITIALS  ·  BACKSPACE TO CORRECT", GAME_WIDTH / 2, 448);
    if (snapshot.pendingInitials.length === 3) {
      this.drawPulsingAction("PRESS ENTER TO SAVE", 500, alpha);
    }
  }

  private drawGameOver(snapshot: GameSnapshot, alpha: number): void {
    const context = this.context;
    this.drawTitle("SIGNAL LOST", 120, 48);
    context.fillStyle = "#ff4fd8";
    context.font = "600 17px monospace";
    context.fillText(
      `FINAL SCORE ${snapshot.score.toString().padStart(7, "0")}  ·  WAVE ${snapshot.wave.toString().padStart(2, "0")}`,
      GAME_WIDTH / 2,
      175,
    );
    this.drawLeaderboard(snapshot.leaderboard, 245, 10);
    this.drawPulsingAction("PRESS SPACE OR ENTER TO RESTART", 650, alpha);
  }

  private drawLeaderboard(entries: readonly LeaderboardEntry[], startY: number, limit: number): void {
    const context = this.context;
    context.shadowBlur = 0;
    context.fillStyle = "#52eaff";
    context.font = "700 14px monospace";
    context.fillText("LOCAL HIGH SCORES", GAME_WIDTH / 2, startY - 26);
    context.font = "600 15px monospace";
    entries.slice(0, limit).forEach((entry, index) => {
      const y = startY + index * 31;
      context.textAlign = "right";
      context.fillStyle = index === 0 ? "#ffcf4a" : "#9ba9cb";
      context.fillText(`${(index + 1).toString().padStart(2, "0")}.`, GAME_WIDTH / 2 - 132, y);
      context.textAlign = "left";
      context.fillStyle = index === 0 ? "#fff4b8" : "#eefeff";
      context.fillText(entry.initials, GAME_WIDTH / 2 - 112, y);
      context.textAlign = "right";
      context.fillStyle = "#ff78df";
      context.fillText(entry.score.toString().padStart(7, "0"), GAME_WIDTH / 2 + 78, y);
      context.fillStyle = "#7181a6";
      context.fillText(`W${entry.wave.toString().padStart(2, "0")}`, GAME_WIDTH / 2 + 142, y);
    });
    context.textAlign = "center";
  }

  private drawPulsingAction(label: string, y: number, alpha: number): void {
    const pulse = 0.55 + Math.sin(performance.now() * 0.004) * 0.25;
    this.context.globalAlpha = alpha * pulse;
    this.context.fillStyle = "#aef7ff";
    this.context.font = "400 15px monospace";
    this.context.fillText(label, GAME_WIDTH / 2, y);
    this.context.globalAlpha = alpha;
  }

  private drawMusicStatus(enabled: boolean): void {
    const context = this.context;
    context.save();
    context.fillStyle = enabled ? "rgb(82 234 255 / 0.65)" : "rgb(155 169 203 / 0.45)";
    context.font = "600 12px monospace";
    context.textAlign = "left";
    context.textBaseline = "bottom";
    context.fillText(`M  MUSIC ${enabled ? "ON" : "OFF"}`, 22, GAME_HEIGHT - 18);
    context.restore();
  }

  private drawScanlines(): void {
    this.context.save();
    this.context.globalAlpha = 0.065;
    this.context.fillStyle = "#000";
    for (let y = 0; y < GAME_HEIGHT; y += 4) {
      this.context.fillRect(0, y, GAME_WIDTH, 1);
    }
    this.context.restore();
  }
}
