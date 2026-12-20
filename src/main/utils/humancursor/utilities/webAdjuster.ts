import { Page, ElementHandle } from 'playwright';
import { HumanizeMouseTrajectory } from './humanCurveGenerator';
import { generateRandomCurveParameters } from './calculateAndRandomize';

async function calculateAbsoluteOffset(
  element: any,
  listOfXAndYOffsets: number[],
): Promise<[number, number]> {
  const dimensions = await element.boundingBox();
  const { width } = dimensions;
  const { height } = dimensions;
  const xFinal = width * listOfXAndYOffsets[0];
  const yFinal = height * listOfXAndYOffsets[1];

  return [Math.round(xFinal), Math.round(yFinal)];
}

export class WebAdjuster {
  private page: Page;

  private originCoordinate: [number, number];

  constructor(page: Page) {
    this.page = page;
    this.originCoordinate = [0, 0];
  }

  async moveTo(
    elementOrPos: ElementHandle | [number, number],
    originCoordinates: [number, number] | null = null,
    absoluteOffset = false,
    relativePosition: number[] | null = null,
    humanCurve: HumanizeMouseTrajectory | null = null,
    steady = false,
  ): Promise<[number, number]> {
    let origin = originCoordinates || this.originCoordinate;

    if (origin == null) {
      origin = [0, 0];
    }

    const preOrigin = [...origin];

    let x: number;
    let y: number;

    if (Array.isArray(elementOrPos)) {
      if (!absoluteOffset) {
        [x, y] = elementOrPos;
      } else {
        x = elementOrPos[0] + preOrigin[0];
        y = elementOrPos[1] + preOrigin[1];
      }
    } else {
      const destination = await this.page.evaluate((element: Node) => {
        const rect = (element as HTMLElement).getBoundingClientRect();
        return { x: Math.round(rect.left), y: Math.round(rect.top) };
      }, elementOrPos);

      if (destination.x < 0) destination.x = 0;
      if (destination.y < 0) destination.y = 0;

      const xRandomOff = Math.random() * (0.8 - 0.2) + 0.2;
      const yRandomOff = Math.random() * (0.8 - 0.2) + 0.2;

      const size = await elementOrPos.boundingBox();
      if (!size) {
        throw new Error('Element size not found');
      }

      x = destination.x + size.width * xRandomOff;
      y = destination.y + size.height * yRandomOff;

      if (relativePosition) {
        const absExactOffset = await calculateAbsoluteOffset(
          elementOrPos,
          relativePosition,
        );
        x += absExactOffset[0];
        y += absExactOffset[1];
      }
    }

    let [
      offsetBoundaryX,
      offsetBoundaryY,
      // eslint-disable-next-line prefer-const
      knotsCount,
      distortionMean,
      distortionStDev,
      distortionFrequency,
      // eslint-disable-next-line prefer-const
      tween,
      // eslint-disable-next-line prefer-const
      targetPoints,
    ] = await generateRandomCurveParameters(
      this.page,
      [origin[0], origin[1]],
      [x, y],
    );

    if (steady) {
      offsetBoundaryX = 10;
      offsetBoundaryY = 10;
      distortionMean = 1.2;
      distortionStDev = 1.2;
      distortionFrequency = 1;
    }

    if (!humanCurve) {
      // eslint-disable-next-line no-param-reassign
      humanCurve = new HumanizeMouseTrajectory([origin[0], origin[1]], [x, y], {
        offset_boundary_x: offsetBoundaryX,
        offset_boundary_y: offsetBoundaryY,
        knots_count: knotsCount,
        distortion_mean: distortionMean,
        distortion_st_dev: distortionStDev,
        distortion_frequency: distortionFrequency,
        tween,
        target_points: targetPoints,
      });
    }

    const extraNumbers = [0, 0];
    const totalOffset = [0, 0];

    for (const point of humanCurve.points) {
      const xOffset = point[0] - origin[0];
      const yOffset = point[1] - origin[1];

      extraNumbers[0] += xOffset - Math.round(xOffset);
      extraNumbers[1] += yOffset - Math.round(yOffset);

      if (Math.abs(extraNumbers[0]) > 1 && Math.abs(extraNumbers[1]) > 1) {
        await this.page.mouse.move(
          Math.round(origin[0] + extraNumbers[0]),
          Math.round(origin[1] + extraNumbers[1]),
        );
        totalOffset[0] += Math.round(extraNumbers[0]);
        totalOffset[1] += Math.round(extraNumbers[1]);
        extraNumbers[0] -= Math.round(extraNumbers[0]);
        extraNumbers[1] -= Math.round(extraNumbers[1]);
      } else if (Math.abs(extraNumbers[0]) > 1) {
        await this.page.mouse.move(
          Math.round(origin[0] + extraNumbers[0]),
          origin[1],
        );
        totalOffset[0] += Math.round(extraNumbers[0]);
        extraNumbers[0] -= Math.round(extraNumbers[0]);
      } else if (Math.abs(extraNumbers[1]) > 1) {
        await this.page.mouse.move(
          origin[0],
          Math.round(origin[1] + extraNumbers[1]),
        );
        totalOffset[1] += Math.round(extraNumbers[1]);
        extraNumbers[1] -= Math.round(extraNumbers[1]);
      }

      [origin[0], origin[1]] = point;

      totalOffset[0] += Math.round(xOffset);
      totalOffset[1] += Math.round(yOffset);
      await this.page.mouse.move(
        origin[0] + Math.round(xOffset),
        origin[1] + Math.round(yOffset),
      );
    }

    totalOffset[0] += Math.round(extraNumbers[0]);
    totalOffset[1] += Math.round(extraNumbers[1]);
    await this.page.mouse.move(
      origin[0] + Math.round(extraNumbers[0]),
      origin[1] + Math.round(extraNumbers[1]),
    );

    // Perform the final mouse move to the destination
    try {
      await this.page.mouse.move(x, y);
    } catch (e) {
      if (Array.isArray(elementOrPos)) {
        await this.page.mouse.move(elementOrPos[0], elementOrPos[1]);
      } else {
        await this.page.mouse.move(
          await elementOrPos.evaluate(
            (el: Element) => el.getBoundingClientRect().left,
          ),
          await elementOrPos.evaluate(
            (el: Element) => el.getBoundingClientRect().top,
          ),
        );
      }

      console.warn(
        `MoveTargetOutOfBoundsException, Cursor Moved to Point, but without Human Trajectory! Error: ${e}, params: ${preOrigin}, ${x}, ${y}, ${totalOffset}`,
      );
    }

    this.originCoordinate = [
      preOrigin[0] + totalOffset[0],
      preOrigin[1] + totalOffset[1],
    ];

    return [preOrigin[0] + totalOffset[0], preOrigin[1] + totalOffset[1]];
  }
}
