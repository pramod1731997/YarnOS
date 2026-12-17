// Optional test on an isolated runner with playwright-core and a Chromium executable.
// The app and all test data stay on loopback. Never target a production origin.
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,existsSync,readFileSync} from 'node:fs';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright-core';
const tmp=mkdtempSync(join(tmpdir(),'yos-ui-'));
const host='127.0.0.1',port=45000+Math.floor(Math.random()*5000);
const url='http://'+host+':'+port;
const pwd=randomUUID();
const env={...process.env,YARNOS_QA_PASS:pwd,YARNOS_PORT:String(port),YARNOS_DATA:tmp,YARNOS_BACKUPS:tmp+'/bk',YARNOS_BACKUP_MIRROR_DIR:'',YARNOS_CERT:'',YARNOS_KEY:'',YARNOS_TEST_FIXTURE:tmp+'/test-fixture.json'};
let proc,browser;
try{
 execFileSync(process.execPath,['tests/workflow.mjs'],{env,stdio:'inherit'});
 execFileSync(process.execPath,['tools/qa/seed-demo.mjs',env.YARNOS_TEST_FIXTURE],{env,stdio:'inherit'});
 proc=spawn(process.execPath,['server/start.mjs'],{env,stdio:['ignore','pipe','inherit']});
 await once(proc.stdout,'data');
 const portable=process.env.CHROME_PATH?null:(await import('@sparticuz/chromium')).default;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||await portable.executablePath(),args:portable?.args.filter(x=>!x.includes("disable-web-security"))||[]});
 const ctx=await browser.newContext({viewport:{width:1366,height:940}});
 const page=await ctx.newPage(),errors=[];
 page.setDefaultTimeout(8000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 await page.goto(url);
 const fill=(name,value)=>page.locator('[name="'+name+'"]').first().fill(value);
 async function login(name){
  await fill('login',name);await fill('password',pwd);assert.equal(await page.locator('[name=label]').count(),0);
  await page.locator('form[data-action=login] button').click();
  await page.waitForSelector('#page');
  await page.waitForFunction(()=>!busy);
 }
 await login('owner');
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 const screens=await page.evaluate(()=>pages);
 const open=key=>page.evaluate(k=>run(k),key);
 const geometry=[];
 for(const width of [1366,768,390,320]){
  await page.setViewportSize({width,height:900});
  for(const lang of ['en','hi','mr']){
   await page.selectOption('#language',lang);
   await page.waitForFunction(()=>!busy);
   for(const key of screens){
    await open(key);
    await page.locator('#guideOpen').click();
    assert.equal(await page.locator('#guide[open] li').count(),3);
    assert.equal(await page.locator('#guide select').inputValue(),key);
    assert(await page.locator('#guide').evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    await page.keyboard.press('Escape');
    const [w,msg,bad,screenName]=await page.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,document.querySelector('#message').textContent,document.querySelector('#page')?.innerText.includes('undefined'),screen]);
    if(w>1)geometry.push([width,lang,key,w]);
    assert(!msg&&!bad&&screenName===key,JSON.stringify([width,lang,key,msg,bad,screenName,errors]));
   }
  }
 }
 console.log('Rendered',screens.length*12,'views. Overflow:',geometry.length,JSON.stringify(geometry.slice(0,8)));
 await page.setViewportSize({width:1366,height:950});
 await page.selectOption('#language','en');await page.waitForFunction(()=>!busy);
 await open('inventory');
 const serial=await page.evaluate(()=>livePacks(currentView.factory)[1].serial);
 await fill('lookup',serial);await page.press('#findCarton input','Enter');
 await page.waitForSelector('#splitForm');
 const first=page.locator('.companyShare').first(),save=page.locator('#splitForm button');
 assert.equal(await page.locator('.companyShare').count(),2);
 await first.fill('7.999');assert(await save.isDisabled());
 await first.fill('8');assert(await save.isEnabled());
 await open('warping');
 await page.locator('details:has(#dispatchBasket)>summary').click();
 const scan=page.locator('#dispatchBasket [name=lookup]');
 const id=await page.evaluate(()=>livePacks(currentView.factory).at(-1).serial);
 for(let n=0;n<2;n++){await scan.fill(id);await scan.press('Enter')}
 assert.equal(await page.locator('#scanList tbody tr').count(),1);
 await open('payroll');
 await page.fill('#cyclePicker','2026-11-15');
 await page.locator('#cycleTable button').first().click();
 await page.waitForSelector('#viewer[open]');
 await page.locator('#dismiss').click();
 await open('backup');
 const form=page.locator('[data-vault=downloadVault]');
 await form.locator('[name=password]').fill(pwd);
 for(const n of ['pass','repeat'])await form.locator('[name='+n+']').fill(pwd+'backup');
 const downloading=page.waitForEvent('download');
 await form.locator('button').click();
 const file=tmp+'/download.json';await(await downloading).saveAs(file);
 const check=page.locator('[data-vault=verifyCopy]');
 await check.locator('[name=file]').setInputFiles(file);
 await check.locator('[name=pass]').fill(pwd+'backup');
 await check.locator('button').click();
 await page.waitForFunction(()=>document.querySelector('#checkResult').textContent.includes('decrypted'));
 console.log('PASS split, scan, payroll, encrypted file verification');
 await open('logout');await login('helper');
 assert.equal(await page.locator('#rail').count(),0);
 await page.waitForFunction(()=>!!localStorage.getItem('yarnos.entry.helper'));
 await ctx.setOffline(true);
 await page.reload({waitUntil:'domcontentloaded'});
 await login('helper');assert.equal(await page.locator('#bench').count(),1);
 assert.equal(await page.locator('#rail').count(),0);
 await page.locator('#guideOpen').click();
 assert.equal(await page.locator('#guide select').count(),0);
 assert.equal(await page.locator('#guide li').count(),3);
 console.log('PASS offline helper reload and restricted access');
 assert.deepEqual(errors,[]);
 assert.equal(geometry.length,0,JSON.stringify(geometry.slice(-10)));
}finally{
 await browser?.close();
 if(proc&&proc.exitCode===null){proc.kill();await once(proc,'exit')}
 rmSync(tmp,{recursive:true,force:true});
}
