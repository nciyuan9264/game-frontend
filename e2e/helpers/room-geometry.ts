import { expect, type Page } from '@playwright/test';

export async function expectSharedMobileRoomFrame(page: Page, roomID: string, seatCount: number) {
  const room = page.locator('[data-game-room-page]');
  await expect(room).toBeVisible();
  await expect(page.locator('[data-game-shell-header]')).toHaveCount(0);
  await expect(room.getByRole('heading',{name:roomID,exact:true})).toBeVisible();
  await expect(room.locator('[data-game-mobile-room-seat]')).toHaveCount(seatCount);
  await expect(room.getByRole('button',{name:'离开当前房间',exact:true})).toBeVisible();
  const geometry = await room.evaluate(element => {
    const rect = (selector:string) => element.querySelector(selector)!.getBoundingClientRect();
    const seats = element.querySelector('[data-game-room-seats]')!;
    return {room:element.getBoundingClientRect(),heading:rect('[data-game-room-heading]'),table:rect('[data-game-mobile-room-table]'),dock:rect('[data-game-room-actions]'),seat:rect('[data-game-mobile-room-seat]'),columns:getComputedStyle(seats).gridTemplateColumns.split(' ').length,padding:getComputedStyle(element.querySelector('[data-game-room-content]')!).paddingLeft,dockPosition:getComputedStyle(element.querySelector('[data-game-room-actions]')!).position};
  });
  expect(geometry.room).toMatchObject({x:0,width:390,height:844});
  expect(geometry.heading).toMatchObject({x:0,width:390,height:57});
  expect(geometry.table).toMatchObject({x:14,width:362});
  expect(geometry.dock.x).toBe(0);
  expect(geometry.dock.width).toBe(390);
  expect(Math.abs(geometry.dock.bottom-844)).toBeLessThanOrEqual(1);
  expect(geometry.columns).toBe(2);
  expect(geometry.padding).toBe('14px');
  expect(geometry.dockPosition).toBe('static');
  expect(geometry.seat.width).toBeGreaterThan(150);
  expect(geometry.seat.height).toBeGreaterThanOrEqual(112);
  expect(geometry.seat.height).toBeLessThanOrEqual(140);
  const action=room.locator('[data-game-room-actions]>button');
  await expect(action).toBeInViewport();
  expect((await action.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  const before=await action.boundingBox();
  await room.locator('[data-game-room-content]').evaluate(node=>node.scrollTop=node.scrollHeight);
  expect(await action.boundingBox()).toEqual(before);
}
