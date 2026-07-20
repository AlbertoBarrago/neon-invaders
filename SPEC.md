# Neon Invaders — Product and Technical Specification

## Product goal

Deliver a responsive, keyboard-first arcade shooter that keeps the readable rules of Space Invaders while emphasizing motion, feedback, enemy variety, and short-session replayability.

## Runtime topology

- Single browser process; no server, network API, framework, or game engine.
- TypeScript modules compiled and bundled by Vite.
- One `requestAnimationFrame` loop with delta-time movement and a 50 ms delta clamp.
- Logical playfield: 960 × 720, stretched across the full viewport and rendered at up to 2× device pixel ratio.
- Expected scale: fewer than 100 active enemies, 250 particles, and 100 projectiles during ordinary play.

## Gameplay rules

- Move freely with the arrow keys or W/A/S/D. Fire with Space. Pause/resume with Escape.
- Coarse-pointer devices receive an analog touch joystick, hold-to-fire control, pause, and music buttons.
- Touch movement and fire support separate simultaneous pointers. FIRE also starts and restarts runs.
- Normal waves descend continuously while drifting horizontally on a sine curve.
- Difficulty increases per wave through formation size, descent speed, shot cadence, projectile speed, and diver cadence.
- Waves continue indefinitely, with a boss encounter every fifth wave.
- Grunts have 1 HP. Tanks have 3 HP and visible hull damage. Divers leave formation and steer toward the player. Every fifth wave contains an Overseer boss with fan and aimed attacks.
- Destroyed enemies have a 10% chance to drop triple shot, a continuous laser reaching the top of the arena, shield, or slow motion. Bosses always drop one.
- A shot volley may contain one or three projectiles. The combo resets only after the entire volley expires without hitting an enemy.
- Kills refresh a three-second combo meter. Every five consecutive kills increases the score multiplier, capped at ×8.
- The player starts with three lives. A shield grants invulnerability for its full duration. High score persists locally when browser storage is available.
- The invasion line is fixed at the bottom of the arena and never follows the player's vertical position.
- A qualifying score opens a three-character initials entry screen. The ten best scores persist locally with wave and timestamp metadata.
- Synthwave music is generated procedurally, can be toggled independently with M, and remembers its setting locally.

## Architecture

- `core`: orchestration, shared configuration, types, and frame lifecycle.
- `entities`: focused mutable models for game objects; drawing stays outside the models.
- `systems`: wave behavior and geometry-only collision detection.
- `rendering`: all Canvas calls, UI easing, CRT treatment, glow, and screen shake.
- `input`: keyboard state plus isolated pointer-based multi-touch controls and native mobile initials input.
- `audio`: lazily unlocked procedural Web Audio synthesis with a look-ahead music sequencer.
- `leaderboard`: schema-validated, sorted, capped local score persistence.

The architecture intentionally avoids an ECS. The game has one world and a small, stable entity set; direct typed collections remain simpler and easier to debug.

## Failure and edge-case handling

- Frame delta is clamped after tab suspension to prevent tunneling and formation jumps.
- Focus loss clears held keys to prevent stuck movement.
- Pointer cancellation, capture loss, and window blur reset joystick and fire state to prevent stuck touch controls.
- Mobile controls account for display safe areas and suppress browser gestures only inside interactive game controls.
- Audio starts only after a user gesture and safely no-ops before activation.
- `localStorage` access is guarded for privacy modes and restricted origins.
- Malformed leaderboard records are discarded before they reach rendering code.
- Music scheduling recovers from suspended audio contexts without attempting to replay missed notes.
- Projectiles and power-ups are culled outside the playfield.
- Entering a new run clears transient state, shot tracking, and active effects.
- Browser resize changes backing resolution without changing simulation coordinates.

## Verification criteria

- `npm run typecheck` passes with strict TypeScript and no `any`.
- `npm run build` creates a production bundle.
- Menu, play, pause, resume, death, restart, and high-score flows work in a browser.
- Movement remains frame-rate independent and the game remains responsive after tab suspension.
- Each enemy and power-up can be visually distinguished without external assets.
- Audio, particles, shake, and hit-stop activate at their intended gameplay events.
