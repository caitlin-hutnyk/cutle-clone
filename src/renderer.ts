import type { Point } from './shape';
import type { CutResult } from './geometry';

export const COLORS = {
  background: '#1a1a2e',
  shapeFill: '#7b2d8e',
  shapeStroke: '#a855f7',
  halfAFill: '#6b7280',
  halfAStroke: '#9ca3af',
  halfBFill: '#7b2d8e',
  halfBStroke: '#a855f7',
  cutLinePreview: '#ffffff',
  cutLineFinal: 'rgba(255, 255, 255, 0.6)',
  invalidLine: '#ef4444',
};

const drawPolygon = (ctx: CanvasRenderingContext2D, points: Point[], fillColor: string, strokeColor: string, lineWidth: number) => {
  if (points.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
};

const computeCentroid = (points: Point[]): Point => {
  let sumX = 0;
  let sumY = 0;
  for (const point of points) {
    sumX += point.x;
    sumY += point.y;
  }
  return { x: sumX / points.length, y: sumY / points.length };
};

const offsetPolygon = (points: Point[], offsetX: number, offsetY: number): Point[] => {
  return points.map((p) => ({ x: p.x + offsetX, y: p.y + offsetY }));
};

export const drawShape = (ctx: CanvasRenderingContext2D, polygon: Point[]) => {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  drawPolygon(ctx, polygon, COLORS.shapeFill, COLORS.shapeStroke, 2);
};

export const drawCutPreview = (ctx: CanvasRenderingContext2D, polygon: Point[], lineStart: Point, lineEnd: Point) => {
  drawShape(ctx, polygon);

  ctx.beginPath();
  ctx.moveTo(lineStart.x, lineStart.y);
  ctx.lineTo(lineEnd.x, lineEnd.y);
  ctx.strokeStyle = COLORS.cutLinePreview;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
};

const computeSplitDirections = (result: CutResult) => {
  const [int1, int2] = result.intersections;
  const dx = int2.x - int1.x;
  const dy = int2.y - int1.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  const perpX = -dy / length;
  const perpY = dx / length;

  // Figure out which side of the cut line each half's centroid is on
  const centroidA = computeCentroid(result.halfA);
  const cutMidX = (int1.x + int2.x) / 2;
  const cutMidY = (int1.y + int2.y) / 2;
  const dotA = (centroidA.x - cutMidX) * perpX + (centroidA.y - cutMidY) * perpY;
  const signA = dotA > 0 ? 1 : -1;

  return { perpX, perpY, signA };
};

const drawResultFrame = (
  ctx: CanvasRenderingContext2D,
  result: CutResult,
  progress: number,
  percentA: number,
  percentB: number,
) => {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  const { perpX, perpY, signA } = computeSplitDirections(result);

  // Ease out cubic
  const eased = 1 - Math.pow(1 - progress, 3);
  const maxGap = 12;
  const gap = maxGap * eased;

  const halfAOffset = offsetPolygon(result.halfA, perpX * gap * signA, perpY * gap * signA);
  const halfBOffset = offsetPolygon(result.halfB, -perpX * gap * signA, -perpY * gap * signA);

  drawPolygon(ctx, halfAOffset, COLORS.halfAFill, COLORS.halfAStroke, 2);
  drawPolygon(ctx, halfBOffset, COLORS.halfBFill, COLORS.halfBStroke, 2);

  // Draw percentage labels on each half (fade in during second half of animation)
  const labelAlpha = Math.max(0, (progress - 0.4) / 0.6);
  if (labelAlpha > 0) {
    const centroidAOffset = computeCentroid(halfAOffset);
    const centroidBOffset = computeCentroid(halfBOffset);

    ctx.globalAlpha = labelAlpha;
    ctx.font = 'bold 36px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Half A label (grey half — use white text)
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 4;
    ctx.fillText(`${percentA}%`, centroidAOffset.x, centroidAOffset.y);

    // Half B label (purple half — use white text)
    ctx.fillText(`${percentB}%`, centroidBOffset.x, centroidBOffset.y);

    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
};

export const animateResult = (
  ctx: CanvasRenderingContext2D,
  result: CutResult,
  percentA: number,
  percentB: number,
  onComplete: () => void,
) => {
  const duration = 450;
  const startTime = performance.now();

  const animate = (now: number) => {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);

    drawResultFrame(ctx, result, progress, percentA, percentB);

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      onComplete();
    }
  };

  requestAnimationFrame(animate);
};

export const drawInvalidCut = (ctx: CanvasRenderingContext2D, polygon: Point[], lineStart: Point, lineEnd: Point) => {
  drawShape(ctx, polygon);

  ctx.beginPath();
  ctx.moveTo(lineStart.x, lineStart.y);
  ctx.lineTo(lineEnd.x, lineEnd.y);
  ctx.strokeStyle = COLORS.invalidLine;
  ctx.lineWidth = 2;
  ctx.stroke();
};
