import { expect, type Page, type Locator } from '@playwright/test';

export async function positionMapCell(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  const move = await target.evaluate(node => {
    const cell = node as SVGGraphicsElement, svg = cell.ownerSVGElement!, matrix = cell.getScreenCTM()!;
    const center = new DOMPoint(0, 0).matrixTransform(matrix), bounds = svg.getBoundingClientRect();
    const tools = svg.parentElement!.querySelector('.board-tools')!.getBoundingClientRect();
    const inside = center.x > bounds.left + 8 && center.x < bounds.right - 8 && center.y > bounds.top + 32 && center.y < bounds.bottom - 8 && !(center.x >= tools.left - 4 && center.y >= tools.top - 4);
    return { inside, x: bounds.left + 4, y: bounds.top + 4, dx: bounds.left + bounds.width / 2 - center.x, dy: bounds.top + bounds.height / 2 - center.y };
  });
  if (!move.inside) {
    await page.mouse.move(move.x, move.y); await page.mouse.down();
    await page.mouse.move(move.x + move.dx, move.y + move.dy, { steps: 8 }); await page.mouse.up();
  }
  await expect.poll(() => target.evaluate(node => {
    const cell = node as SVGGraphicsElement, point = new DOMPoint(0, 0).matrixTransform(cell.getScreenCTM()!);
    return document.elementFromPoint(point.x, point.y)?.closest('[data-hex]') === cell;
  })).toBe(true);
  return target.evaluate(node => { const point = new DOMPoint(0, 0).matrixTransform((node as SVGGraphicsElement).getScreenCTM()!); return { x: point.x, y: point.y }; });
}

export async function clickMapCell(page: Page, target: Locator) {
  const point = await positionMapCell(page, target);
  if (page.viewportSize()!.width < 768) await page.touchscreen.tap(point.x, point.y); else await page.mouse.click(point.x, point.y);
}
