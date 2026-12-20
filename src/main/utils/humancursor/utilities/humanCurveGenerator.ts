import { Easing } from '@tweenjs/tween.js';

type Point = [number, number];

export class HumanizeMouseTrajectory {
  private fromPoint: Point;

  private toPoint: Point;

  public points: Point[];

  constructor(fromPoint: Point, toPoint: Point, options: any = {}) {
    this.fromPoint = fromPoint;
    this.toPoint = toPoint;
    this.points = this.generateCurve(options);
  }

  private generateCurve(options: any): Point[] {
    const {
      offset_boundary_x = 80,
      offset_boundary_y = 80,
      knots_count = 2,
      distortion_mean = 1,
      distortion_st_dev = 1,
      distortion_frequency = 0.5,
      tweening = Easing.Quadratic.Out,
      target_points = 100,
    } = options;

    const leftBoundary =
      Math.min(this.fromPoint[0], this.toPoint[0]) - offset_boundary_x;
    const rightBoundary =
      Math.max(this.fromPoint[0], this.toPoint[0]) + offset_boundary_x;
    const downBoundary =
      Math.min(this.fromPoint[1], this.toPoint[1]) - offset_boundary_y;
    const upBoundary =
      Math.max(this.fromPoint[1], this.toPoint[1]) + offset_boundary_y;

    const internalKnots = this.generateInternalKnots(
      leftBoundary,
      rightBoundary,
      downBoundary,
      upBoundary,
      knots_count,
    );
    let points = this.generatePoints(internalKnots);
    points = this.distortPoints(
      points,
      distortion_mean,
      distortion_st_dev,
      distortion_frequency,
    );
    points = this.tweenPoints(points, tweening, target_points);

    return points;
  }

  private generateInternalKnots(
    leftBoundary: number,
    rightBoundary: number,
    downBoundary: number,
    upBoundary: number,
    knotsCount: number,
  ): Point[] {
    // eslint-disable-next-line no-param-reassign
    if (knotsCount < 0) knotsCount = 0;
    if (leftBoundary > rightBoundary)
      throw new Error(
        'left_boundary must be less than or equal to right_boundary',
      );
    if (downBoundary > upBoundary)
      throw new Error(
        'down_boundary must be less than or equal to upper_boundary',
      );

    const knots: Point[] = [];
    for (let i = 0; i < knotsCount; i++) {
      const x = Math.random() * (rightBoundary - leftBoundary) + leftBoundary;
      const y = Math.random() * (upBoundary - downBoundary) + downBoundary;
      knots.push([x, y]);
    }
    return knots;
  }

  private generatePoints(knots: Point[]): Point[] {
    const midPtsCount = Math.max(
      Math.abs(this.fromPoint[0] - this.toPoint[0]),
      Math.abs(this.fromPoint[1] - this.toPoint[1]),
      2,
    );

    // eslint-disable-next-line no-param-reassign
    knots = [this.fromPoint, ...knots, this.toPoint];
    return this.calculatePointsInCurve(midPtsCount, knots);
  }

  private distortPoints(
    points: Point[],
    mean: number,
    stdDev: number,
    frequency: number,
  ): Point[] {
    const distorted: Point[] = [points[0]];
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i];
      const delta =
        Math.random() < frequency ? this.randomNormal(mean, stdDev) : 0;
      distorted.push([x, y + delta]);
    }
    distorted.push(points[points.length - 1]);
    return distorted;
  }

  private randomNormal(mean: number, stdDev: number): number {
    return mean + stdDev * this.boxMuller();
  }

  private boxMuller(): number {
    let u = 0;
    let v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }

  private tweenPoints(
    points: Point[],
    tweening: any,
    targetPoints: number,
  ): Point[] {
    const res: Point[] = [];
    for (let i = 0; i < targetPoints; i++) {
      const t = i / (targetPoints - 1);
      const index = Math.floor(tweening(t) * (points.length - 1));
      res.push(points[index]);
    }
    return res;
  }

  private calculatePointsInCurve(n: number, points: Point[]): Point[] {
    const curvePoints: Point[] = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = this.bernsteinPolynomial(
        t,
        points.map((p) => p[0]),
      );
      const y = this.bernsteinPolynomial(
        t,
        points.map((p) => p[1]),
      );
      curvePoints.push([x, y]);
    }
    return curvePoints;
  }

  private bernsteinPolynomial(t: number, points: number[]): number {
    const n = points.length - 1;
    let result = 0;
    for (let i = 0; i <= n; i++) {
      result += this.binomial(n, i) * t ** i * (1 - t) ** (n - i) * points[i];
    }
    return result;
  }

  private binomial(n: number, k: number): number {
    return this.factorial(n) / (this.factorial(k) * this.factorial(n - k));
  }

  private factorial(num: number): number {
    return num <= 1 ? 1 : num * this.factorial(num - 1);
  }
}
