import type { Point } from './shape';

export interface DragState {
  start: Point;
  end: Point;
}

export type GameState = 'idle' | 'cutting' | 'result';

export interface InteractionCallbacks {
  onCutPreview: (start: Point, end: Point) => void;
  onCutFinalize: (start: Point, end: Point) => void;
  onNewShape: () => void;
  getGameState: () => GameState;
}

export const setupInteraction = (canvas: HTMLCanvasElement, callbacks: InteractionCallbacks) => {
  let dragState: DragState | null = null;

  const getCanvasPoint = (event: MouseEvent): Point => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  };

  canvas.addEventListener('mousedown', (event: MouseEvent) => {
    if (callbacks.getGameState() !== 'idle') return;
    dragState = {
      start: getCanvasPoint(event),
      end: getCanvasPoint(event),
    };
  });

  canvas.addEventListener('mousemove', (event: MouseEvent) => {
    if (!dragState) return;
    dragState.end = getCanvasPoint(event);
    callbacks.onCutPreview(dragState.start, dragState.end);
  });

  const finalizeCut = () => {
    if (!dragState) return;

    const dx = dragState.end.x - dragState.start.x;
    const dy = dragState.end.y - dragState.start.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > 5) {
      callbacks.onCutFinalize(dragState.start, dragState.end);
    }

    dragState = null;
  };

  canvas.addEventListener('mouseup', finalizeCut);
  canvas.addEventListener('mouseleave', finalizeCut);

  document.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.code === 'Space') {
      event.preventDefault();
      callbacks.onNewShape();
    }
  });
};
