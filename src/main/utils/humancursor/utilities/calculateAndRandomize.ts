import { Page } from 'playwright';
import { Easing } from '@tweenjs/tween.js';

export async function generateRandomCurveParameters(
  driver: Page,
  preOrigin: [number, number],
  postDestination: [number, number],
): Promise<
  [
    number,
    number,
    number,
    number,
    number,
    number,
    (t: number) => number,
    number,
  ]
> {
  // 获取视口大小
  const size = await driver.evaluate(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  if (!size) {
    throw new Error('Viewport size not found');
  }

  const viewportWidth = size.width;
  const viewportHeight = size.height;

  const minWidth = viewportWidth * 0.15;
  const maxWidth = viewportWidth * 0.85;
  const minHeight = viewportHeight * 0.15;
  const maxHeight = viewportHeight * 0.85;

  const tweenOptions = [
    Easing.Quadratic.Out,
    Easing.Quintic.InOut,
    Easing.Sinusoidal.InOut,
    Easing.Quartic.InOut,
    Easing.Exponential.InOut,
    Easing.Cubic.InOut,
    Easing.Circular.InOut,
    Easing.Linear.None,
    Easing.Sinusoidal.Out,
    Easing.Quartic.Out,
    Easing.Quintic.Out,
    Easing.Cubic.Out,
    Easing.Circular.Out,
  ];

  const tween = tweenOptions[Math.floor(Math.random() * tweenOptions.length)];
  let offsetBoundaryX = Math.floor(Math.random() * (45 - 20 + 1)) + 20; // Random choice in range
  let offsetBoundaryY = Math.floor(Math.random() * (45 - 20 + 1)) + 20; // Random choice in range
  let knotsCount = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    .sort(() => Math.random() - 0.5)
    .slice(0, 1)[0];

  const distortionMean = Math.random() * (1.1 - 0.8) + 0.8;
  const distortionStDev = Math.random() * (1.1 - 0.85) + 0.85;
  const distortionFrequency = Math.random() * (0.7 - 0.25) + 0.25;

  const targetPoints = Math.floor(Math.random() * (60 - 35 + 1)) + 35;

  if (
    minWidth > preOrigin[0] ||
    maxWidth < preOrigin[0] ||
    minHeight > preOrigin[1] ||
    maxHeight < preOrigin[1]
  ) {
    offsetBoundaryX = 0;
    offsetBoundaryY = 0;
    knotsCount = 1;
  }
  if (
    minWidth > postDestination[0] ||
    maxWidth < postDestination[0] ||
    minHeight > postDestination[1] ||
    maxHeight < postDestination[1]
  ) {
    offsetBoundaryX = 0;
    offsetBoundaryY = 0;
    knotsCount = 1;
  }

  return [
    offsetBoundaryX,
    offsetBoundaryY,
    knotsCount,
    distortionMean,
    distortionStDev,
    distortionFrequency,
    tween,
    targetPoints,
  ];
}
