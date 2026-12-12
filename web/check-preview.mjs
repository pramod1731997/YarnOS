import { chromium } from "playwright";
import { strict as assert } from "node:assert";

const browser = await chromium.launch();
try {
  for (const width of [320, 390, 820, 1200]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error));
    await page.goto(new URL("./dist/YarnOS.html", import.meta.url).href);
    assert.equal(await page.locator("[data-view]").count(), 0);
    for (const [unit, kg, machines] of [["0", 455, 5], ["1", 362, 6], ["all", 817, 11]]) {
      await page.selectOption("#unit", unit);
      assert.equal(await page.innerText("#metrics strong >> nth=0"), kg + " kg");
      assert.equal(await page.innerText("#status"), machines + " running");
      assert.equal(await page.locator("#cartons tr").count(), unit === "all" ? 4 : 2);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await page.screenshot({ path: "Business-" + width + ".png", fullPage: true });
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
