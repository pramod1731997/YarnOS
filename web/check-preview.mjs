import { chromium } from "playwright";
import { strict as assert } from "node:assert";

const browser = await chromium.launch();
try {
  for (const width of [320, 390, 1200]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error));
    await page.goto(new URL("./dist/YarnOS.html", import.meta.url).href);
    for (const theme of ["A", "B", "C"]) {
      await page.click("[data-view=" + theme + "]");
      assert.equal(await page.locator("body").getAttribute("class"), theme);
      for (const [unit, kg] of [["0", "455"], ["1", "362"], ["all", "817"]]) {
        await page.selectOption("#unit", unit);
        assert.ok((await page.innerText("#metrics")).includes(kg));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
      if (width !== 320) {
        await page.screenshot({ path: theme + "-" + width + ".png", fullPage: true });
      }
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
