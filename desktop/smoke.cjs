const assert = require('node:assert/strict');
const { _electron: electron } = require('playwright');

async function assertKeypad(page) {
  // Native resizing can report the new viewport before the compositor and visual viewport catch up.
  await page.waitForFunction(() => {
    const keys = Array.from(document.querySelectorAll('.keypad button'));
    return keys.length === 20 && document.documentElement.scrollHeight <= innerHeight && keys.every(key => {
      const rect = key.getBoundingClientRect();
      return rect.width > 0 && Math.abs(rect.width - rect.height) < 1 &&
        rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight &&
        document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)?.closest('button') === key;
    });
  }, undefined, { timeout: 10000 });
}

async function main() {
  const executablePath = process.argv[2];
  assert(executablePath, 'Pass the installed Calculator executable path.');
  const application = await electron.launch({ executablePath, args: [] });
  try {
    const page = await application.firstWindow();
    const window = await application.browserWindow(page);
    await page.locator('.keypad').waitFor();
    const size = await window.evaluate(win => win.getContentSize());
    await assertKeypad(page);

    // Resize the outer window to its native minimum, including the title bar.
    await window.evaluate(win => win.setSize(...win.getMinimumSize()));
    await page.waitForFunction(({ width, height }) => innerWidth < width && innerHeight < height, {
      width: size[0], height: size[1]
    });
    await assertKeypad(page);

    for (const selector of ['[data-digit="1"]', '[data-op="+"]', '[data-digit="2"]', '[data-action="equals"]']) {
      await page.locator(selector).click();
    }
    assert.equal(await page.locator('#result').textContent(), '3');
    await page.locator('.history-button').click();
    assert.equal(await page.locator('.history-list .answer').first().textContent(), '3');
    await page.locator('.history-panel .close-panel').click();
    await page.locator('.tools-button').click();
    assert(await page.locator('.tools-panel').isVisible());
    await page.locator('.tools-panel .close-panel').click();

    await application.evaluate(({ shell }) => {
      globalThis.calculatorTestUrl = new Promise(resolve => {
        shell.openExternal = async url => { resolve(url); };
      });
    });
    await page.keyboard.press('Escape');
    for (const key of ['3', '+', '3', 'Enter']) await page.keyboard.press(key);
    assert.equal(await page.locator('#result').textContent(), '6');
    assert.equal(await application.evaluate(() => globalThis.calculatorTestUrl), 'https://yljsq.yljsq.org/');
    assert(page.url().startsWith('file:'));
    console.log('Installed Calculator passed layout, click, shortcuts, history, tools and external navigation checks.');
  } finally {
    await application.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
