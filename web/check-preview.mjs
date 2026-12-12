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
    await click('people');
    await enter('helper');
    await page.waitForSelector('button[data-action=disable]');
    await click('logout');
    await enter('helper');
    await page.getByText('Awaiting owner approval').waitFor();
    await enter('owner');
    await click('devices');
    await click('approve');
    await page.waitForSelector('button[data-action=revoke]');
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
