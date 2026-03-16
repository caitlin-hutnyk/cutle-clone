import './style.css';
import type { Point } from './shape';
import { generateBlob } from './shape';
import type { CutResult } from './geometry';
import { splitPolygon } from './geometry';
import { drawShape, drawCutPreview, animateResult, drawInvalidCut } from './renderer';
import type { GameState } from './interaction';
import { setupInteraction } from './interaction';

const CANVAS_SIZE = 500;
const MIN_RADIUS = 100;
const MAX_RADIUS = 200;

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const instructionElement = document.getElementById('instruction')!;
const resultMessageElement = document.getElementById('result-message')!;
const offCenterElement = document.getElementById('off-center')!;
const newShapeButton = document.getElementById('new-shape')!;

let currentPolygon: Point[] = [];
let gameState: GameState = 'idle';

const center = CANVAS_SIZE / 2;

const clearAnimationClasses = (element: HTMLElement) => {
  element.classList.remove('fade-in', 'fade-in-delay', 'fade-in-delay-2');
};

const showInstruction = () => {
  instructionElement.classList.remove('hidden');
  resultMessageElement.classList.add('hidden');
  offCenterElement.classList.add('hidden');
  newShapeButton.classList.remove('highlight');
  clearAnimationClasses(resultMessageElement);
  clearAnimationClasses(offCenterElement);
  instructionElement.textContent = 'Click and drag to cut in half';
};

const showResult = (result: CutResult) => {
  instructionElement.classList.add('hidden');
  resultMessageElement.classList.remove('hidden');
  offCenterElement.classList.remove('hidden');
  newShapeButton.classList.add('highlight');

  const total = result.areaA + result.areaB;
  const smaller = Math.round((Math.min(result.areaA, result.areaB) / total) * 100);
  const offPercent = Math.abs(50 - smaller);

  if (result.ratio >= 0.495) {
    resultMessageElement.textContent = 'Perfect!';
    resultMessageElement.className = 'perfect fade-in';
  } else if (result.ratio >= 0.45) {
    resultMessageElement.textContent = 'Close!';
    resultMessageElement.className = 'close fade-in';
  } else {
    resultMessageElement.textContent = 'Not quite — try again';
    resultMessageElement.className = 'miss fade-in';
  }

  offCenterElement.className = 'fade-in-delay';
  offCenterElement.textContent = offPercent === 0 ? 'Dead center!' : `${offPercent}% off center`;
};

const newShape = () => {
  currentPolygon = generateBlob(center, center, MIN_RADIUS, MAX_RADIUS);
  gameState = 'idle';
  drawShape(ctx, currentPolygon);
  showInstruction();
  canvas.style.cursor = 'crosshair';
};

setupInteraction(canvas, {
  getGameState: () => gameState,

  onCutPreview: (start: Point, end: Point) => {
    gameState = 'cutting';
    instructionElement.classList.add('hidden');
    drawCutPreview(ctx, currentPolygon, start, end);
  },

  onCutFinalize: (start: Point, end: Point) => {
    const result = splitPolygon(currentPolygon, start, end);

    if (!result) {
      drawInvalidCut(ctx, currentPolygon, start, end);
      setTimeout(() => {
        gameState = 'idle';
        drawShape(ctx, currentPolygon);
        showInstruction();
      }, 300);
      return;
    }

    gameState = 'result';
    canvas.style.cursor = 'default';

    const total = result.areaA + result.areaB;
    const percentA = Math.round((result.areaA / total) * 100);
    const percentB = 100 - percentA;

    animateResult(ctx, result, percentA, percentB, () => {
      showResult(result);
    });
  },

  onNewShape: newShape,
});

newShapeButton.addEventListener('click', newShape);

newShape();
