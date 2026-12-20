import Jimp from 'jimp';
import jsQR, { QRCode } from 'jsqr';

interface Point {
  x: number;
  y: number;
}

interface QRCodeResult {
  data: string;
  location: {
    topRightCorner: Point;
    topLeftCorner: Point;
    bottomRightCorner: Point;
    bottomLeftCorner: Point;
    topRightFinderPattern: Point;
    topLeftFinderPattern: Point;
    bottomLeftFinderPattern: Point;
    bottomRightAlignmentPattern?: Point;
  };
}

export class AdvancedQRCodeReader {
  /**
   * 读取图片中的所有二维码
   * @param imagePath 图片路径
   * @returns 解码后的数据数组
   */
  static async readQRCodes(imagePath: string): Promise<QRCodeResult[]> {
    try {
      const image = await Jimp.read(imagePath);
      const { width, height } = image.bitmap;
      const qrCodeImage = new Uint8ClampedArray(width * height * 4);

      let i = 0;
      image.scan(0, 0, width, height, (x, y, idx) => {
        qrCodeImage[i++] = image.bitmap.data[idx + 0];
        qrCodeImage[i++] = image.bitmap.data[idx + 1];
        qrCodeImage[i++] = image.bitmap.data[idx + 2];
        qrCodeImage[i++] = image.bitmap.data[idx + 3];
      });

      const results: QRCodeResult[] = [];
      const scannedAreas: Set<string> = new Set();

      for (let y = 0; y < height; y += 10) {
        for (let x = 0; x < width; x += 10) {
          if (scannedAreas.has(`${x},${y}`)) continue;

          const code = this.scanAreaForQRCode(qrCodeImage, width, height, x, y);
          if (code) {
            results.push({
              data: code.data,
              location: code.location,
            });

            // 标记已扫描区域
            this.markScannedArea(scannedAreas, code.location);
          }
        }
      }

      return results;
    } catch (error) {
      console.error('Error reading QR codes:', error);
      throw error;
    }
  }

  private static scanAreaForQRCode(
    imageData: Uint8ClampedArray,
    fullWidth: number,
    fullHeight: number,
    startX: number,
    startY: number,
    scanSize: number = 100,
  ): QRCode | null {
    const endX = Math.min(startX + scanSize, fullWidth);
    const endY = Math.min(startY + scanSize, fullHeight);
    const width = endX - startX;
    const height = endY - startY;

    const subImageData = new Uint8ClampedArray(width * height * 4);
    let i = 0;

    for (let y = startY; y < endY; y++) {
      for (let x = startX; x < endX; x++) {
        const idx = (y * fullWidth + x) * 4;
        subImageData[i++] = imageData[idx];
        subImageData[i++] = imageData[idx + 1];
        subImageData[i++] = imageData[idx + 2];
        subImageData[i++] = imageData[idx + 3];
      }
    }

    return jsQR(subImageData, width, height);
  }

  private static markScannedArea(
    scannedAreas: Set<string>,
    location: QRCodeResult['location'],
  ) {
    const {
      topLeftCorner,
      topRightCorner,
      bottomLeftCorner,
      bottomRightCorner,
      topLeftFinderPattern,
      topRightFinderPattern,
      bottomLeftFinderPattern,
    } = location;

    const minX = Math.min(
      topLeftCorner.x,
      topRightCorner.x,
      bottomLeftCorner.x,
      bottomRightCorner.x,
      topLeftFinderPattern.x,
      topRightFinderPattern.x,
      bottomLeftFinderPattern.x,
    );
    const maxX = Math.max(
      topLeftCorner.x,
      topRightCorner.x,
      bottomLeftCorner.x,
      bottomRightCorner.x,
      topLeftFinderPattern.x,
      topRightFinderPattern.x,
      bottomLeftFinderPattern.x,
    );
    const minY = Math.min(
      topLeftCorner.y,
      topRightCorner.y,
      bottomLeftCorner.y,
      bottomRightCorner.y,
      topLeftFinderPattern.y,
      topRightFinderPattern.y,
      bottomLeftFinderPattern.y,
    );
    const maxY = Math.max(
      topLeftCorner.y,
      topRightCorner.y,
      bottomLeftCorner.y,
      bottomRightCorner.y,
      topLeftFinderPattern.y,
      topRightFinderPattern.y,
      bottomLeftFinderPattern.y,
    );

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        scannedAreas.add(`${x},${y}`);
      }
    }
  }
}
