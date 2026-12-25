import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
const states: Record<string, { key: string; phase: string }[]> = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url), 'utf8'));
import { statePreviewPath } from '../src/features/dev-preview/config';
import type { GameKey } from '../src/features/home/model/gameCatalog';

test.describe.configure({ mode: 'parallel' });
const selected = process.env.GAME_UI_GAMES?.split(',');
for (const [game, scenarios] of Object.entries(states)) {
  if (selected && !selected.includes(game)) continue;
  for (const [width,height] of [[320,568],[1440,900]]) {
    test(`${game}: every engine phase and final layout at ${width}×${height}`, async ({page},info) => {
      test.setTimeout(120000);
      await page.setViewportSize({width,height});
      const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
      for (const scenario of scenarios) {
        await page.goto(statePreviewPath(game as GameKey,scenario.key));
        await expect(page.locator('[data-game-match-viewport],[data-game-final-result]').first()).toBeVisible();
        await page.evaluate(()=>document.fonts.ready);
        const measurements=await page.evaluate(()=>{
          const unreachable:string[]=[];
          for(const button of document.querySelectorAll<HTMLButtonElement>('button')){
            if(!button.checkVisibility()||button.disabled||!button.textContent?.match(/确认|提交|掷|下一回合|选择|结束/))continue;
            const bounds=button.getBoundingClientRect();if(!bounds.height)continue;
            let top=0,bottom=innerHeight,owner:HTMLElement|null=null;
            for(let parent=button.parentElement;parent;parent=parent.parentElement){
              const box=parent.getBoundingClientRect(),overflow=getComputedStyle(parent).overflowY;
              if(/auto|scroll/.test(overflow)&&parent.scrollHeight>parent.clientHeight+1){owner=parent;break;}
              if(/hidden|clip/.test(overflow)){top=Math.max(top,box.top);bottom=Math.min(bottom,box.bottom);}
              if(parent instanceof HTMLDialogElement&&parent.open)break;
            }
            if(bounds.top>=top-1&&bounds.bottom<=bottom+1)continue;
            const box=owner?.getBoundingClientRect();
            if(owner&&box&&box.top>=-1&&box.bottom<=innerHeight+1&&(owner.dataset.gameScrollRegion||owner.dataset.gameMobileScrollOwner||owner.getAttribute('aria-label')))continue;
            unreachable.push(button.textContent.trim().slice(0,50));
          }
          return{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,unreachable};
        });
        await info.attach(scenario.key+'.json',{body:JSON.stringify(measurements),contentType:'application/json'});
        expect(measurements.width,scenario.key).toBeLessThanOrEqual(width+1);
        expect(measurements.height,scenario.key).toBeLessThanOrEqual(height+1);
        expect(measurements.unreachable,scenario.key).toEqual([]);
      }
      expect(errors).toEqual([]);
    });
  }
}
