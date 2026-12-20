import { Page, ElementHandle } from 'playwright';
import { WebAdjuster } from './utilities/webAdjuster';

export class WebCursor {
  private page: Page;

  private human: WebAdjuster;

  private originCoordinates: [number, number];

  constructor(driver: Page) {
    this.page = driver;
    this.human = new WebAdjuster(this.page);
    this.originCoordinates = [0, 0];
  }

  async moveTo(
    element: ElementHandle<Element> | [number, number],
    relativePosition?: [number, number] | null,
    originCoordinates?: [number, number] | null,
    absoluteOffset = false,
    steady: boolean = false,
  ): Promise<[number, number] | boolean> {
    if (!(await this.scrollIntoViewOfElement(element))) {
      return false;
    }
    if (!originCoordinates) {
      // eslint-disable-next-line no-param-reassign
      originCoordinates = this.originCoordinates;
    }

    this.originCoordinates = await this.human.moveTo(
      element,
      originCoordinates,
      absoluteOffset,
      relativePosition,
      null,
      steady,
    );
    return this.originCoordinates;
  }

  async clickOn(
    element: ElementHandle<Element> | [number, number],
    relativePosition?: [number, number] | null,
    originCoordinates?: [number, number] | null,
    numberOfClicks = 1,
    clickDuration = 0,
    absoluteOffset = false,
    steady = false,
  ): Promise<boolean> {
    await this.moveTo(
      element,
      relativePosition,
      originCoordinates,
      absoluteOffset,
      steady,
    );
    await this.click(numberOfClicks, clickDuration);
    return true;
  }

  async click(numberOfClicks = 1, clickDuration = 0): Promise<boolean> {
    for (let i = 0; i < numberOfClicks; i++) {
      if (clickDuration) {
        await this.page.mouse.down(); // 按下鼠标左键
        await this.page.waitForTimeout(clickDuration * 1000); // 转换为毫秒
        await this.page.mouse.up(); // 释放鼠标左键
      } else {
        await this.page.mouse.down(); // 默认点击
        await this.page.waitForTimeout(Math.random() * (280 - 170) + 170); // 随机暂停
        await this.page.mouse.up();
      }
      await this.page.waitForTimeout(Math.random() * (280 - 170) + 170); // 随机暂停
    }
    return true;
  }

  async moveByOffset(x: number, y: number, steady = false): Promise<boolean> {
    this.originCoordinates = await this.human.moveTo(
      [x, y],
      null,
      true,
      null,
      null,
      steady,
    );
    return true;
  }

  async dragAndDrop(
    dragFromElement: ElementHandle<Element> | [number, number],
    dragToElement: ElementHandle<Element> | [number, number],
    dragFromRelativePosition?: [number, number] | null,
    dragToRelativePosition?: [number, number] | null,
    steady = false,
  ): Promise<boolean> {
    if (!dragFromRelativePosition) {
      await this.moveTo(dragFromElement);
    } else {
      await this.moveTo(dragFromElement, dragFromRelativePosition);
    }

    await this.page.mouse.down(); // 按下鼠标左键

    if (!dragToElement) {
      await this.page.mouse.down(); // 如果没有拖动目标，默认点击
    } else {
      await this.moveTo(dragToElement, dragToRelativePosition, null, steady);
    }

    await this.page.mouse.up(); // 释放鼠标左键

    return true;
  }

  async controlScrollBar(
    scrollBarElement: ElementHandle<Element>,
    amountByPercentage: [number, number],
    orientation: 'horizontal' | 'vertical' = 'horizontal',
    steady = false,
  ): Promise<boolean> {
    await this.moveTo(scrollBarElement);
    await this.page.mouse.down(); // 按下鼠标左键

    const direction = orientation === 'horizontal';

    if (direction) {
      await this.moveTo(
        scrollBarElement,
        [amountByPercentage[0], Math.random() * 100],
        null,
        steady,
      );
    } else {
      await this.moveTo(
        scrollBarElement,
        [Math.random() * 100, amountByPercentage[1]],
        null,
        steady,
      );
    }

    await this.page.mouse.up(); // 释放鼠标左键

    return true;
  }

  async scrollIntoViewOfElement(
    element: ElementHandle<Element> | [number, number],
  ): Promise<boolean> {
    if (Array.isArray(element)) {
      // 用户应输入正确的坐标
      return true;
    }

    const isInViewport = await this.page.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return (
        rect.top >= 0 &&
        rect.left >= 0 &&
        rect.bottom <=
          (window.innerHeight || document.documentElement.clientHeight) &&
        rect.right <=
          (window.innerWidth || document.documentElement.clientWidth)
      );
    }, element);

    if (!isInViewport) {
      await this.page.evaluate((el) => {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, element);
      await new Promise((resolve) =>
        setTimeout(resolve, Math.random() * (1400 - 800) + 800),
      ); // 随机暂停
    }
    return true;
  }

  async showCursor(): Promise<void> {
    await this.page.evaluate(() => {
      const body = document.querySelector('body');
      if (!body) return;

      const traceDiv = document.createElement('div');
      body.appendChild(traceDiv);
      traceDiv.style.position = 'absolute';
      traceDiv.style.width = '5px';
      traceDiv.style.height = '5px';
      traceDiv.style.backgroundColor = 'red';
      traceDiv.style.borderRadius = '50%';
      traceDiv.style.zIndex = '100'; // 降低 z-index 值
      traceDiv.style.pointerEvents = 'none'; // 确保鼠标事件可以穿透轨迹点

      body.addEventListener('mousemove', (e) => {
        const clone = traceDiv.cloneNode(true) as HTMLElement;
        clone.style.left = `${e.pageX}px`;
        clone.style.top = `${e.pageY}px`;
        // 可选：设置一个定时器自动移除轨迹点，例如 1 秒后
        setTimeout(() => {
          clone.remove();
        }, 5000);
        body.appendChild(clone);
      });
    });
  }
}
