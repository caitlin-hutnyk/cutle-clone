import type { Point } from './shape';

export interface Intersection {
  point: Point;
  edgeIndex: number;
  parameterAlongEdge: number;
  parameterAlongCutLine: number;
}

export interface CutResult {
  halfA: Point[];
  halfB: Point[];
  areaA: number;
  areaB: number;
  ratio: number;
  intersections: [Point, Point];
}

const lineSegmentIntersection = (
  a: Point, b: Point,
  c: Point, d: Point,
): { t: number; u: number } | null => {
  const denominator = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x);
  if (Math.abs(denominator) < 1e-10) return null;

  const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / denominator;
  const u = ((c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x)) / denominator;

  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return { t, u };
  }
  return null;
};

export const findIntersections = (polygon: Point[], lineStart: Point, lineEnd: Point): Intersection[] => {
  const intersections: Intersection[] = [];

  for (let i = 0; i < polygon.length; i++) {
    const edgeStart = polygon[i];
    const edgeEnd = polygon[(i + 1) % polygon.length];
    const result = lineSegmentIntersection(lineStart, lineEnd, edgeStart, edgeEnd);

    if (result) {
      intersections.push({
        point: {
          x: lineStart.x + result.t * (lineEnd.x - lineStart.x),
          y: lineStart.y + result.t * (lineEnd.y - lineStart.y),
        },
        edgeIndex: i,
        parameterAlongEdge: result.u,
        parameterAlongCutLine: result.t,
      });
    }
  }

  intersections.sort((a, b) => a.parameterAlongCutLine - b.parameterAlongCutLine);
  return intersections;
};

const shoelaceArea = (points: Point[]): number => {
  let area = 0;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += points[i].x * points[j].y;
    area -= points[j].x * points[i].y;
  }
  return Math.abs(area) / 2;
};

export const splitPolygon = (polygon: Point[], lineStart: Point, lineEnd: Point): CutResult | null => {
  const intersections = findIntersections(polygon, lineStart, lineEnd);

  if (intersections.length !== 2) return null;

  const [int1, int2] = intersections;

  // Determine the indices for walking along the polygon
  // int1.edgeIndex means the intersection is on the edge from polygon[edgeIndex] to polygon[edgeIndex+1]
  // We insert at edgeIndex+1 position conceptually
  const startIdx1 = (int1.edgeIndex + 1) % polygon.length;
  const startIdx2 = (int2.edgeIndex + 1) % polygon.length;

  // Half A: from int1, walk forward through polygon vertices to int2
  const halfA: Point[] = [int1.point];
  let idx = startIdx1;
  while (idx !== startIdx2) {
    halfA.push(polygon[idx]);
    idx = (idx + 1) % polygon.length;
  }
  halfA.push(int2.point);

  // Half B: from int2, walk forward through polygon vertices to int1
  const halfB: Point[] = [int2.point];
  idx = startIdx2;
  while (idx !== startIdx1) {
    halfB.push(polygon[idx]);
    idx = (idx + 1) % polygon.length;
  }
  halfB.push(int1.point);

  const areaA = shoelaceArea(halfA);
  const areaB = shoelaceArea(halfB);
  const total = areaA + areaB;
  const ratio = Math.min(areaA, areaB) / total;

  return {
    halfA,
    halfB,
    areaA,
    areaB,
    ratio,
    intersections: [int1.point, int2.point],
  };
};
