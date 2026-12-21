import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const [variant, port, profilePort, dist] = process.argv.slice(2);
const output = resolve('evidence', variant);
await mkdir(output, { recursive: true });
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser = await chromium.launch();
const results = { browser: browser.version(), viewport: '1440 × 900', cpuThrottle: 4, samples: [], profile: [] };
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

async function run(url, profile, capture) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.goto(url);
    await page.getByRole('button', { name: 'Student demo' }).waitFor();
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const coldScripts = await page.evaluate(() => performance.getEntriesByType('resource')
      .filter(entry => /\.js$/.test(new URL(entry.name).pathname))
      .map(entry => new URL(entry.name).pathname.split('/').at(-1)));

    await page.getByRole('button', { name: 'Student demo' }).click();
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByRole('heading', { name: 'Learning overview' }).waitFor();
    const resultsLink = page.getByRole('link', { name: 'Results', exact: true });
    const scroll = page.getByRole('region', { name: 'Scrollable results' });
    const rows = page.locator('[data-result-row]');

    let events = [];
    if (capture && profile) {
      cdp.on('Tracing.dataCollected', ({ value }) => events.push(...value));
      await cdp.send('Tracing.start', { categories: 'devtools.timeline,blink.user_timing,v8,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
    }

    await resultsLink.evaluate(link => {
      performance.mark('quizalem-route-start');
      link.click();
    });
    await page.getByRole('heading', { name: 'Assessment results' }).waitFor();
    await rows.first().waitFor();
    const visibleMs = await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => {
      performance.mark('quizalem-route-visible');
      performance.measure('Results route to next paint', 'quizalem-route-start', 'quizalem-route-visible');
      resolve(performance.getEntriesByName('Results route to next paint').at(-1).duration);
    }))));
    assert.match(await page.getByRole('status').filter({ hasText: 'attempts' }).innerText(), /5,000 of 5,000/);
    const mountedRows = await rows.count();
    const metrics = await cdp.send('Memory.getDOMCounters');

    await page.getByRole('button', { name: 'Dataset notes' }).evaluate(button => {
      performance.clearMeasures('ResultsTable:update');
      performance.mark('quizalem-notes-start');
      button.click();
    });
    await page.locator('#dataset-notes').waitFor();
    const notesRender = await page.evaluate(() => {
      performance.mark('quizalem-notes-visible');
      performance.measure('Notes button to visible text', 'quizalem-notes-start', 'quizalem-notes-visible');
      return performance.getEntriesByName('ResultsTable:update').at(-1)?.duration ?? 0;
    });
    const mountRender = await page.evaluate(() => performance.getEntriesByName('ResultsTable:mount').at(-1)?.duration ?? 0);
    if (profile) assert.ok(mountRender > 0, 'React profiling build missing timings');
    const jsAfterRoute = await page.evaluate(() => performance.getEntriesByType('resource')
      .filter(entry => /\.js$/.test(new URL(entry.name).pathname))
      .map(entry => new URL(entry.name).pathname.split('/').at(-1)));
    if (capture && profile) {
      const done = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
      await cdp.send('Tracing.end');
      await done;
      await writeFile(resolve(output, 'chrome-trace.json'), JSON.stringify({ traceEvents: events }));
      events = [];
    }
    if (capture && !profile) {
      await page.screenshot({ path: resolve(output, 'results.png') });
      await page.getByRole('searchbox').fill('QA-5000');
      await page.getByText('1 of 5,000 attempts').waitFor();
      assert.match(await rows.first().innerText(), /QA-5000/);
      await page.getByRole('searchbox').fill('');
      await page.getByLabel('Sort by').selectOption('score');
      await page.waitForFunction(() => document.querySelector('[data-result-row] .result-score')?.textContent === '100%');
      await page.getByLabel('Sort by').selectOption('id');
      await scroll.evaluate(node => { node.scrollTop = node.scrollHeight; });
      await page.getByRole('cell', { name: 'QA-5000', exact: true }).waitFor();
      await page.waitForFunction(() => {
        const row = document.querySelector('[data-result-row][aria-rowindex="5001"]');
        const viewport = document.querySelector('.results-scroll').getBoundingClientRect();
        return row && row.getBoundingClientRect().bottom <= viewport.bottom + 1;
      });
      await page.setViewportSize({ width: 390, height: 844 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.deepEqual(errors, []);
    }

    return { mountedRows, documentNodes: metrics.nodes, visibleMs, notesRender, mountRender, coldScripts, jsAfterRoute };
  } finally { await context.close(); }
}

try {
  // One warmup and five measured visits per build, each in a fresh context.
  for (const [profile, activePort] of [[false, port], [true, profilePort]]) {
    for (let index = 0; index < 6; index++) {
      const sample = await run('http://localhost:' + activePort, profile, index === 1);
      if (index) (profile ? results.profile : results.samples).push(sample);
      console.log(variant, profile ? 'profile' : 'production', index, sample.mountedRows, sample.mountRender.toFixed(1));
    }
  }
  const initial = results.samples[0].coldScripts;
  const deferred = results.samples[0].jsAfterRoute.filter(name => !initial.includes(name));
  const sizes = async names => Promise.all(names.map(async name => {
    const bytes = await readFile(resolve(dist, 'assets', name));
    return { name, raw: bytes.length, gzip: gzipSync(bytes).length };
  }));
  results.bundles = { initial: await sizes(initial), deferredOnResults: await sizes(deferred) };
  results.median = Object.fromEntries([
    ...['mountedRows', 'documentNodes', 'visibleMs'].map(key => [key, median(results.samples.map(sample => sample[key]))]),
    ...['mountRender', 'notesRender'].map(key => [key, median(results.profile.map(sample => sample[key]))]),
  ]);
  await writeFile(resolve(output, 'benchmark.json'), JSON.stringify(results, null, 2));
  console.log(results.median, results.bundles);
} finally { await browser.close(); }
