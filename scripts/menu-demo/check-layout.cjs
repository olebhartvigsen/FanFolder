// Run with the same Playwright and CHROMIUM setup as render.cjs.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.route('https://**', route => route.abort());
    await page.goto(pathToFileURL(path.resolve(__dirname, '../../index.html')).href);
    assert.equal(await page.locator('.menu-demo :is(button,[role="button"],video[controls])').count(),0);
    const failures = [];
    for (const [width, height] of [[1440,900], [1366,600], [1024,500], [1024,375], [768,1024], [844,390], [640,320], [390,844], [320,568]]) {
      await page.setViewportSize({ width, height });
      const m = await page.evaluate(() => {
        scrollTo(0, 0);
        const box = s => document.querySelector(s).getBoundingClientRect();
        const nav = box('#topnav').bottom;
        if (matchMedia('(max-width: 960px)').matches) {
          // In the stacked layout the demo follows the download buttons.
          scrollTo(0, box('#demo-stage').top - nav - 8);
        }
        const stage = box('#demo-stage');
        return {
          top: stage.top, height: stage.height, bottom: stage.bottom, nav,
          aspectError: Math.abs(stage.height * 420 / 626 - stage.width),
          width: stage.width,
          overflow: document.documentElement.scrollWidth > innerWidth,
        };
      });
      const fits = m.width > 0 && m.top >= m.nav && m.bottom <= height - 4 && m.aspectError < 1 && !m.overflow;
      if(width===1440) assert.equal(m.width,420,'The full-size demo should not shrink on a tall desktop');
      console.log(`${width}x${height}: demo ${m.height.toFixed(1)}px, top ${m.top.toFixed(1)}, bottom ${m.bottom.toFixed(1)} (${fits ? 'fits' : 'FAIL'})`);
      if (!fits) failures.push(`${width}x${height}`);
    }
    assert.deepEqual(failures, [], 'The full animation must fit below the navigation');
  } finally { await browser.close(); }
})().catch(err => { console.error(err.message); process.exitCode = 1; });
