import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser = await chromium.launch({ channel: 'chromium' });
try {
  for (const variant of ['baseline', 'optimized']) {
    const root = resolve('evidence', variant);
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto('devtools://devtools/bundled/devtools_app.html?panel=timeline');
    await page.locator('input[type=file]').setInputFiles(resolve(root, 'chrome-trace.json'));
    await page.getByText('Summary', { exact: true }).first().waitFor({ timeout: 15000 }).catch(() => {});
    console.log(variant, (await page.locator('body').innerText()).slice(0, 350));
    await page.mouse.click(249, 210);
    await page.screenshot({ path: resolve(root, 'chrome-performance.png'), clip: { x: 0, y: 40, width: 1440, height: 435 } });
    await page.close();

    const lighthouse = await browser.newPage({ viewport: { width: 1360, height: 820 } });
    await lighthouse.goto(pathToFileURL(resolve(root, 'lighthouse-1.report.html')).href);
    await lighthouse.getByText('Performance', { exact: true }).first().waitFor();
    await lighthouse.screenshot({ path: resolve(root, 'lighthouse.png') });
    await lighthouse.close();
  }
} finally { await browser.close(); }
