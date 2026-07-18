import { GAME_HEIGHT, GAME_WIDTH } from "../core/config";

export interface Star {
  x: number;
  y: number;
  speed: number;
  size: number;
  alpha: number;
  hue: number;
}

export class Starfield {
  public readonly stars: Star[] = [];

  public constructor() {
    const layers = [
      { count: 60, speed: 12, size: 0.8, alpha: 0.3 },
      { count: 35, speed: 28, size: 1.2, alpha: 0.55 },
      { count: 18, speed: 58, size: 1.8, alpha: 0.85 },
    ];
    for (const layer of layers) {
      for (let index = 0; index < layer.count; index += 1) {
        this.stars.push({
          x: Math.random() * GAME_WIDTH,
          y: Math.random() * GAME_HEIGHT,
          speed: layer.speed,
          size: layer.size,
          alpha: layer.alpha,
          hue: Math.random() > 0.8 ? 315 : 190,
        });
      }
    }
  }

  public update(deltaTime: number): void {
    for (const star of this.stars) {
      star.y += star.speed * deltaTime;
      if (star.y > GAME_HEIGHT) {
        star.y = 0;
        star.x = Math.random() * GAME_WIDTH;
      }
    }
  }
}

