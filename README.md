<div align="center">

# Neon Invaders

**A synthwave invasion. Four enemy classes. One ship. No mercy.**

[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Canvas](https://img.shields.io/badge/HTML5-Canvas-e34f26?logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
[![Vite](https://img.shields.io/badge/Vite-7-646cff?logo=vite&logoColor=white)](https://vite.dev/)
[![Runtime dependencies](https://img.shields.io/badge/runtime_dependencies-0-52eaff)](./package.json)

A fast, fullscreen arcade shooter inspired by *Space Invaders*, rebuilt around fluid movement, escalating enemy behavior, procedural audio, and excessive neon.

### [Play Neon Invaders](https://albertobarrago.github.io/neon-invaders/)

<img src="./docs/images/neon-invaders-hero.webp" alt="Neon Invaders player ship firing a cyan laser through a synthwave enemy formation toward the Overseer boss" width="100%" />

</div>

## Why it feels different

- **Fluid formations** — enemies descend with layered sine-wave drift instead of rigid grid steps.
- **Four enemy classes** — grunts, armored tanks, kamikaze divers, and multi-pattern bosses.
- **Escalating pressure** — every wave increases movement speed, fire rate, formation size, and dive frequency.
- **Four power-ups** — triple shot, full-height laser, timed invulnerability, and five-second bullet time.
- **Combo scoring** — chain kills to raise the multiplier; completely missing a volley breaks it.
- **Local arcade leaderboard** — enter three initials after a qualifying run and keep a persistent top 10.
- **Arcade-grade feedback** — hit-stop, screen shake, impact sparks, explosions, engine trails, glow, and subtle CRT scanlines.
- **Procedural soundtrack** — synthwave bass, arpeggios, drums, and every sound effect are synthesized at runtime.

## Enemy roster

| Enemy | Behavior | Durability |
| --- | --- | ---: |
| Grunt | Formation fighter and basic shooter | 1 HP |
| Tank | Armored ship with visible hull damage | 3 HP |
| Diver | Breaks formation and dives toward the player | 1 HP |
| Overseer | Appears every fifth wave with aimed and fan attacks | Scaling HP |

## Controls

| Action | Keyboard |
| --- | --- |
| Move | `W` `A` `S` `D` or arrow keys |
| Fire | `Space` |
| Start / restart | `Space` or `Enter` |
| Pause / resume | `Escape` |
| Toggle music | `M` |

The ship can move throughout the arena. The invasion line remains fixed at the bottom, so pushing forward is risky without causing an artificial game over.

### Mobile controls

- Drag the virtual joystick to move freely.
- Hold `FIRE` for continuous shooting; the same button starts and restarts a run.
- Use the top-right buttons to toggle music or pause.
- Tap the initials area after a qualifying score to open the native keyboard.

Touch controls appear automatically on coarse-pointer devices and support simultaneous movement and firing. Landscape orientation provides the clearest playfield, while portrait remains supported.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```sh
git clone https://github.com/AlbertoBarrago/neon-invaders.git
cd neon-invaders
npm install
npm run dev
```

Vite prints the local URL. Audio activates after the first keyboard interaction because browsers require a user gesture before starting Web Audio.

## Production build

```sh
npm run typecheck
npm run build
npm run preview
```

The generated static site is written to `dist/` and can be deployed to any static host.

## Architecture

```text
src/
├── audio/       Procedural Web Audio synthesis
├── core/        Game state, loop, configuration, and shared types
├── entities/    Player, enemies, projectiles, power-ups, and particles
├── input/       Keyboard, pointer, multi-touch, and initials input
├── leaderboard/ Validated local top-ten persistence
├── rendering/   Canvas renderer, HUD, glow, shake, and overlays
└── systems/     Wave behavior and collision detection
```

The game runs on one `requestAnimationFrame` loop with delta-time movement and a clamped frame delta for safe recovery after tab suspension. Simulation coordinates use a 960 × 720 logical arena, while the canvas fills the viewport and renders at up to 2× device pixel ratio.

The design deliberately avoids an ECS: the entity set is small and stable, so explicit typed collections are easier to inspect, balance, and maintain. [`SPEC.md`](./SPEC.md) documents gameplay rules, failure handling, and engineering decisions.

## Technical constraints

- Vanilla TypeScript with strict compiler settings and no `any`
- HTML5 Canvas rendering with no framework or game engine
- Zero runtime dependencies and no external game assets
- Procedural sound effects with the Web Audio API
- Procedural synthwave music with an independently persisted mute setting
- Local top-ten leaderboard with guarded and validated `localStorage` access
- Responsive fullscreen layout
- Safe-area-aware mobile controls with pointer capture and no touch dependencies
