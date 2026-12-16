// Optional browser acceptance test. Requires Playwright and Chrome.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { createApp } = require('../server.cjs');
const fs = require('node:fs'),
  path = require('node:path');
let code;
const { server, db } = createApp({
  dbFile: ':memory:',
  sendRegistrationMail: async (payload) => {
    code = payload.code;
  },
});
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const root = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => {
      console.error(e);
      errors.push(e);
    });
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.route(root + 'xingxu-world/**', async (route) => {
      const file = new URL(route.request().url()).pathname.split('/').pop() || 'index.html';
      const folder = route.request().url().includes('/assets/') ? 'assets' : '';
      await route.fulfill({ path: path.resolve(__dirname, '../dist', folder, file) });
    });
    page.setDefaultTimeout(3500);
    const click = (s) => page.locator(s).first().click(),
      select = (id) => page.selectOption('[name=role]', String(id));
    const trial = root + 'xingxu-world/community.html';
    for (const w of [360, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width: w, height: 900 });
      for (const dest of [
        'index.html',
        'atlas.html?character=night',
        'community.html',
        'xingxu-world/index.html',
        'xingxu-world/community.html',
        'xingxu-world/admin.html',
      ]) {
        await page.goto(root + dest);
        if (dest.endsWith('admin.html')) await select(2);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (over > 1) errors.push([w, dest, over]);
      }
    }
    await page.setViewportSize({ width: 1366, height: 850 });
    await page.goto(trial);
    if (process.env.SCREENSHOT) await page.screenshot({ path: process.env.SCREENSHOT });
    assert.equal(await page.locator('article').count(), 12);
    await click('[data-act=save]');
    await click('#popup [data-id="1"]');
    await click('a[href="?view=saved"]');
    assert.equal(await page.locator('article').count(), 2);
    await page.goto(trial + '?post=7');
    await select(1);
    await click('a[href="?view=write&edit=7"],a[href*="edit=7"]');
    await page.fill('[name=title]', '旅途手記');
    await click('[data-act=draft]');
    await click('[href*="draft="]');
    await click('#editor .primary');
    await page.getByRole('heading', { name: '旅途手記' }).waitFor();
    await click('.wordmark');
    await click('[href="?view=write"]');
    await page.fill('[name=title]', '夜色中的星空');
    await page.fill('[name=body]', '這是一段測試旅程。');
    await click('[data-act=preview]');
    await click('[data-close]');
    await click('#editor .primary');
    await page.fill('#comment textarea', '好美的星空');
    await click('#comment button');
    assert.equal(await page.locator('.entry').count(), 1);
    await click('.wordmark');
    await click('article>a[href="?post=1"]');
    await click('[data-act=report]');
    await page.fill('#report textarea', '測試內容');
    await click('#report button');
    await select(2);
    await click('[data-act=hide]');
    await select(1);
    assert.equal(await page.locator('article>a[href="?post=1"]').count(), 0);
    await select(2);
    await click('[href="?admin=posts"]');
    await click('[data-act=visibility][data-id="1"]');
    await select(1);
    assert.equal(await page.locator('article>a[href="?post=1"]').count(), 1);
    await select(2);
    await click('a[href="?admin=catalog"]');
    await click('[data-act=catalog]');
    await page.fill('#catalog [name=name]', '藍天');
    await click('#catalog .primary');
    await click('a[href="?view=catalog"]');
    await page.getByRole('heading', { name: '藍天' }).waitFor();
    await select(1);
    await click('.wordmark');
    await click('[data-act=language]');
    await click('[data-act=theme]');
    await page.reload();
    assert.equal(await page.inputValue('[name=role]'), 'guest');
    assert.equal(await page.locator('.filters small').textContent(), '36 posts');
    await page.goto(root + 'community.html');
    await click('[data-auth-trigger]');
    await click('[data-auth-mode=register]');
    await page.fill('#auth-name', '測試旅人');
    await page.fill('#auth-email', 'browser@example.test');
    await click('#auth-send-code');
    await page.waitForFunction(() => document.querySelector('#auth-send-code').dataset.wait);
    await page.fill('#auth-code', code);
    await page.fill('#auth-form [name=password]', 'Sky!River83@Cloud');
    await page.fill('[name=passwordConfirm]', 'Sky!River83@Cloud');
    await page.check('[name=acceptedTerms]');
    await click('#auth-submit');
    await page.locator('#auth-dialog').waitFor({ state: 'hidden' });
    const id = db.prepare("SELECT id FROM users WHERE email='browser@example.test'").get().id;
    db.prepare("UPDATE users SET role='admin' WHERE id=?").run(id);
    await page.goto(root + 'admin.html');
    await page.locator('.overview-grid').waitFor();
    await page.goto(root + 'trial.html');
    await page.setViewportSize({ width: 360, height: 800 });
    await select(1);
    await click('.dock a[href="?view=write"]');
    await page.fill('#editor input[name=title]', 'Draft title');
    await click('[data-act=draft]');
    await select(2);
    await click('a[href="?admin=overview"]');
    await click('a[href="?view=catalog"]');
    await click('a[href="?view=drafts"]');
    assert.equal(await page.locator('a[href*="draft="]').count(), 0);
    await select(1);
    assert.equal(await page.locator('a[href*="draft="]').count(), 1);
    await click('[data-act=reset]');
    await page.waitForURL('**?reset=1');
    assert.equal(await page.inputValue('[name=role]'), 'guest');
    await page.goto(root + 'atlas.html?world=sky');
    await click('[data-art]');
    await click('#next');
    await page.keyboard.press('Escape');
    await page.goto(root + 'index.html');
    await click('[data-character="1"]');
    assert.equal(await page.getAttribute('#character-image', 'src'), 'assets/mozhou.webp');
    assert.deepEqual(errors, []);
    console.log('Browser checks passed');
  } finally {
    await browser.close();
  }
})()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => server.close());
