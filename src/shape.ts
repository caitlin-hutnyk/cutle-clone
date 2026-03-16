export interface Point {
  x: number;
  y: number;
}

const catmullRom = (p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point => {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
};

export const generateBlob = (centerX: number, centerY: number, minRadius: number, maxRadius: number): Point[] => {
  const numControlPoints = 8 + Math.floor(Math.random() * 3); // 8-10
  const angleStep = (2 * Math.PI) / numControlPoints;

  const controlPoints: Point[] = [];
  for (let i = 0; i < numControlPoints; i++) {
    const angleJitter = (Math.random() - 0.5) * angleStep * 0.3;
    const angle = i * angleStep + angleJitter;
    const radius = minRadius + Math.random() * (maxRadius - minRadius);
    controlPoints.push({
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius,
    });
  }

  const samplesPerSegment = 50;
  const polygon: Point[] = [];

  for (let i = 0; i < numControlPoints; i++) {
    const p0 = controlPoints[(i - 1 + numControlPoints) % numControlPoints];
    const p1 = controlPoints[i];
    const p2 = controlPoints[(i + 1) % numControlPoints];
    const p3 = controlPoints[(i + 2) % numControlPoints];

    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment;
      polygon.push(catmullRom(p0, p1, p2, p3, t));
    }
  }

  return polygon;
};
