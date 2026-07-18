# Neon Invaders

A synthwave browser arcade shooter built with strict TypeScript and HTML5 Canvas. It uses no runtime dependencies, external assets, frameworks, or game engines.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Production verification:

```sh
npm run typecheck
npm run build
npm run preview
```

## Controls

- `W` / `A` / `S` / `D` or arrow keys: move freely across the arena
- `Space`: fire, start, or restart
- `Enter`: start or restart
- `Escape`: pause or resume

## Gameplay

Normal waves mix grunts, three-hit tanks, and kamikaze divers. Every fifth wave is an Overseer boss encounter. Enemy speed, fire rate, formation size, and diver frequency scale with the wave.

Destroyed enemies can drop triple shot, a continuous full-height laser, shield, or five-second bullet time. Consecutive kills build a score multiplier, but a completely missed shot volley breaks the combo.

## Architecture

The game uses a single delta-time loop and small, explicit entity classes. `Game` owns state and orchestration; `WaveSystem` owns formation behavior; `Renderer` owns every Canvas operation; input and procedural Web Audio are isolated modules. See [SPEC.md](./SPEC.md) for rules and engineering decisions.
