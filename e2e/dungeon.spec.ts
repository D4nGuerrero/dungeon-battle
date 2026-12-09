import {test,expect,type Page} from '@playwright/test';
async function claimStarts(a:Page,b?:Page){for(let i=0;i<30;i++){if(await a.locator('.board').isVisible())return;const pages=b?[a,b]:[a];let clicked=false;for(const p of pages){const button=p.getByRole('button',{name:'Roll for start point'});if(await button.isVisible()&&await button.isEnabled()){await button.click();clicked=true;break;}}if(!clicked)await a.waitForTimeout(350);else await a.waitForTimeout(180);}await expect(a.locator('.board')).toBeVisible();}
test('offline game, AI turns, readable rules and responsive mobile board',async({page},info)=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 await page.getByPlaceholder('Adventurer name').fill('Mobile Hero');
 await page.getByRole('button',{name:'Rules',exact:true}).click();
 await expect(page.getByRole('heading',{name:'How to play'})).toBeVisible();
 expect(await page.locator('.rules p').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
 await page.getByRole('button',{name:'Close panel'}).click();
 await page.getByRole('button',{name:'Start local game'}).click();
 await expect(page.getByRole('heading',{name:'Your party'})).toBeVisible();
 await page.getByRole('button',{name:'Begin adventure'}).click();
 await claimStarts(page);
 await expect(page.locator('.board')).toBeVisible();
 const board=await page.locator('.board').boundingBox();expect(board!.width).toBeLessThanOrEqual(390);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.getByRole('button',{name:'Inventory',exact:true}).click();await expect(page.getByRole('heading',{name:'Inventory'})).toBeVisible();
 await page.getByRole('button',{name:'Close panel'}).click();
 await page.screenshot({path:info.outputPath('mobile-dungeon.png'),fullPage:true});
 await page.reload();await page.getByRole('button',{name:'Resume saved local game'}).click();await expect(page.locator('.board')).toBeVisible();
});
test('two independent browser sessions join, play and reconnect after refresh',async({browser},info)=>{
 const c1=await browser.newContext(),c2=await browser.newContext();const a=await c1.newPage(),b=await c2.newPage();
 try{
  await a.goto('/');await a.getByPlaceholder('Adventurer name').fill('Host Hero');await a.getByRole('button',{name:'Create online room'}).click();
  await expect(a.getByRole('heading',{name:'Your party'})).toBeVisible();await expect(a).toHaveURL(/room=[a-z0-9-]+/);
  await b.goto(a.url());await b.getByPlaceholder('Adventurer name').fill('Guest Hero');await b.getByRole('button',{name:'Join',exact:true}).click();
  await expect(b.getByRole('heading',{name:'Your party'})).toBeVisible();
  await expect(a.getByRole('heading',{name:'Guest Hero'})).toBeVisible();
  await b.getByRole('button',{name:'Mark ready'}).click();await expect(a.getByRole('button',{name:'Begin adventure'})).toBeEnabled();
  await a.getByRole('button',{name:'Begin adventure'}).click();await claimStarts(a,b);
  await expect(a.locator('.board')).toBeVisible();await expect(b.locator('.board')).toBeVisible();
  const active=await a.getByRole('button',{name:'Open treasure'}).isVisible()?a:b;
  const inactive=active===a?b:a;
  await active.reload();await expect(active.locator('.board')).toBeVisible();await expect(active.getByRole('button',{name:'Open treasure'})).toBeEnabled();
  await active.getByRole('button',{name:'Open treasure'}).click();
  await expect(active.getByText('1 opened',{exact:true})).toBeVisible();await expect(inactive.getByText('1 opened',{exact:true})).toBeVisible();
  await expect(active.getByText('Host Hero',{exact:true}).first()).toBeVisible();
  await expect(active.getByText('Guest Hero',{exact:true}).first()).toBeVisible();
  await active.screenshot({path:info.outputPath('desktop-dungeon.png'),fullPage:true});
 }finally{await c1.close();await c2.close();}
});
