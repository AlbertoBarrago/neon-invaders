import "./styles.css";
import { Game } from "./core/Game";
import { GameLoop } from "./core/GameLoop";
import { TouchInput } from "./input/TouchInput";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
if (canvas === null) {
  throw new Error("Game canvas was not found.");
}

const touchControls = document.querySelector<HTMLElement>("#touch-controls");
if (touchControls === null) {
  throw new Error("Touch controls were not found.");
}

const touchInput = new TouchInput(touchControls);
const game = new Game(canvas, touchInput);
const loop = new GameLoop(
  (deltaTime) => game.update(deltaTime),
  () => game.render(),
);

canvas.focus();
loop.start();
