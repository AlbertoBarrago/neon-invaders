import "./styles.css";
import { Game } from "./core/Game";
import { GameLoop } from "./core/GameLoop";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
if (canvas === null) {
  throw new Error("Game canvas was not found.");
}

const game = new Game(canvas);
const loop = new GameLoop(
  (deltaTime) => game.update(deltaTime),
  () => game.render(),
);

canvas.focus();
loop.start();

