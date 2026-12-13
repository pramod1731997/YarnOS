import { chromium } from "playwright";
import { strict as assert } from "node:assert";

const browser = await chromium.launch();
try {
  for (const width of [320, 390, 820, 1200]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error));
    await page.goto(new URL("./dist/YarnOS.html", import.meta.url).href);
    const click = action => page.locator('button[data-action="' + action + '"]').click();
    const enter = async login => {
      await page.fill('[name=login]', login);
      await page.fill('[name=password]', 'sample-only-1234');
      if (await page.locator('[name=label]').count()) await page.fill('[name=label]', 'Demo tablet');
      await page.locator('form button').click();
    };
    await page.waitForSelector('[data-action=setup]');
    await page.screenshot({ path: 'Setup-' + width + '.png', fullPage:true });
    await enter('owner');
    for (const [unit, kg, machines] of [["0",455,5],["1",362,6],["all",817,11]]) {
      await page.selectOption('#unit', unit);
      assert.equal(await page.locator('#metrics strong').first().innerText(), kg+' kg');
      assert.equal(await page.innerText('#status'), machines+' running');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await page.screenshot({ path: 'Business-' + width + '.png', fullPage:true });
    await click('factory');
    const batch = page.locator('form[data-action=addMachines]');
    await batch.locator('[name=count]').fill('6');
    await batch.locator('button').click();
    await page.getByText('U01-M06', {exact:true}).waitFor();
    await page.locator('button[data-action=edit]').first().click();
    await page.selectOption('[name=Astate]', 'active');
    await page.fill('[name=Aquality]', 'Q01');
    await page.fill('[name=Atpm]', '800');
    await click('both');
    await page.fill('[name=Bquality]', 'Q02');
    await page.selectOption('[name=Bdirection]', 'Z');
    await page.locator('form[data-action=saveMachine] button.primary').click();
    await page.getByText('Q02 · 800 Z').waitFor();
    await page.getByText('Q01 · 800 S').waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await click('people');
    await enter('helper');
    await page.waitForSelector('button[data-action=disable]');
    await click('logout');
    await enter('helper');
    await page.getByText('Entry access · U01').waitFor();
    assert.equal(await page.locator('#metrics, button[data-action=people]').count(),0);
    for (const language of ['hi','mr','en']) {
      await page.selectOption('#language',language);
      await page.waitForFunction(() => !busy);
      assert.equal(await page.locator('html').getAttribute('lang'),language);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
