// No network forwarding. Alternate cycles and media exist only in temporary copies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const siteRoutes = require('./site-routes.cjs');
const root = path.resolve(__dirname, '../public');
const engine = process.env.BROWSER || 'chromium';
const origin = 'https://soundr.app';
const first = 'be-good-matt-suave';
const firstPath = `/remix-invite/${first}`;
const preview = 'https://deploy-preview-123--soundr-test.netlify.app';
const firstHref = `/remixer-intake?invite=${first}`;
const evidence = process.env.EVIDENCE_DIR;

async function test(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  try {
    await context.route('**/*', siteRoutes(root));
    const page = await context.newPage();
    const cta = page.getByRole('link', { name: 'Request to join' });
    for (const suffix of ['', '/', '?cycle-key=wrong&invite=wrong']) {
      assert.equal((await page.goto(origin + firstPath + suffix)).status(), 200);
      assert.equal(await page.locator('h1').innerText(), 'Be Good');
      assert.match(await page.locator('main').innerText(), /Invited by Matt Suave/);
      assert.equal(await cta.getAttribute('href'), firstHref);
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), origin + firstPath);
      assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), origin + firstPath);
      assert.match(await page.locator('meta[property="og:title"]').getAttribute('content'), /Be Good/);
      assert.match(await page.locator('meta[property="og:description"]').getAttribute('content'), /Matt Suave/);
      assert.equal(await page.locator('meta[property="og:image"], main img, main form').count(), 0);
      assert.equal(await page.getByText('Cover artwork unavailable').isVisible(), true);
    }
    for (const slug of ['', '/', '/made-up', '/%3Cbad%3E', `/__proto__?invite=${first}`, `/${first}/unrelated`]) {
      assert.equal((await page.goto(`${origin}/remix-invite${slug}`)).status(), 404);
      assert.equal(await page.locator('h1').innerText(), 'Remix invite not found');
      assert.equal(await cta.count(), 0);
      assert.equal(await page.getByRole('link', { name: 'Back to Soundr' }).getAttribute('href'), '/');
    }
    console.log('PASS static no-JS landing, both slash variants, canonical and share text, no-art fallback, scoped 404/no credit');
  } finally { await context.close(); }

  const { invites, generate } = require('../tools/remix-invites.cjs');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'soundr-invites-'));
  try {
    fs.cpSync(root, tmp, { recursive: true });
    const png = '/assets/remix-invite/test-only.png';
    // Tiny PNG, not artist media. It never enters the checked-in public tree.
    fs.writeFileSync(path.join(tmp, png), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZsAAAAASUVORK5CYII=', 'base64'));
    const alternate = { slug: 'fixture-track-matt-suave', invitation: 'fixture-invitation', cycle: 'fixture-cycle', referral: 'fixture-referral', artist: 'Matt Suave', track: 'Fixture & <Second> “Track”', cover: png, portrait: png };
    const other = { slug: 'fixture-track-other-artist', invitation: 'fixture-other-invitation', cycle: 'fixture-other-cycle', referral: 'fixture-other-referral', artist: 'Fixture Artist', track: 'Fixture Third Track' };
    const rows = [...invites, alternate, other];
    assert.throws(() => generate(tmp, [{ ...invites[0], referral: 'changed' }]), /issued/i);
    assert.throws(() => generate(tmp, [...invites, { ...alternate, referral: invites[0].referral }]), /duplicate/i);
    assert.throws(() => generate(tmp, [...invites, { ...alternate, cover: '/assets/remix-invite/missing.png' }]), /media/i);
    generate(tmp, rows);
    generate(tmp, rows, { check: true, previous: [invites[0], alternate] });
    assert.throws(() => generate(tmp, [invites[0], { ...alternate, cycle: 'reassigned' }, other], { previous: rows }), /issued/i);
    await journey(browser, tmp, [invites[0], alternate, other]);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

async function journey(browser, fixture, entries) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const serveProductionSource = siteRoutes(root);
  const serveFixtureSource = siteRoutes(fixture);
  const errors = [], posts = [];
  let status = 200, alternateSource = false;
  page.on('pageerror', e => errors.push(e.message));
  await context.route('**/*', route => {
    const req = route.request();
    if (req.method() === 'POST') {
      posts.push({ url: req.url(), type: req.headers()['content-type'], data: Object.fromEntries(new URLSearchParams(req.postData())) });
      return route.fulfill({ status, body: 'Local interception only' });
    }
    return (alternateSource ? serveFixtureSource : serveProductionSource)(route);
  });
  const cta = page.getByRole('link', { name: 'Request to join' });
  const sheet = page.locator('#sheet');
  const submit = page.locator('#accessSubmit');
  const done = page.locator('#confirmation');
  const fill = async () => {
    await page.locator('#accessEmail').fill('qa@example.com');
    await page.locator('#firstName').fill('Test &');
    await page.locator('#lastName').fill('Name');
    await page.locator('#artistName').fill('Visitor Alias');
  };
  const expected = entry => ({
    'form-name': 'soundr-interest', audience: 'remixer', path: 'remixer', 'bot-field': '',
    email: 'qa@example.com', 'first-name': 'Test &', 'last-name': 'Name', name: 'Test & Name',
    'label-name': '', role: '', 'artist-name': 'Visitor Alias',
    ...(entry && { 'invitation-key': entry.invitation, 'cycle-key': entry.cycle, 'referral-key': entry.referral,
      'referring-artist': entry.artist, 'referring-track': entry.track, phone: '', instagram: '', soundcloud: '', note: '' })
  });
  const lastPost = entry => assert.deepEqual(posts.at(-1), { url: origin + '/', type: 'application/x-www-form-urlencoded', data: expected(entry) });
  try {
    const ordinaryDoor = page.locator('.card [data-path=remixer]');
    const remixerTab = page.locator('.tab[data-path=remixer]');
    const ordinaryReselection = [];
    for (const entry of ['homepage', 'closed invite', 'switched from invite']) {
      await page.goto(preview + (entry === 'homepage' ? '/' : firstHref));
      if (entry === 'closed invite') await page.locator('#closeSheet').click();
      if (entry === 'switched from invite') {
        await page.locator('.tab[data-path=artist]').click();
        await remixerTab.click();
      } else await ordinaryDoor.click();
      const email = page.locator('#accessEmail');
      await email.fill('draft@example.com');
      await remixerTab.click();
      if (await email.inputValue() !== '') ordinaryReselection.push(`${entry}: draft retained`);
      await fill(); await submit.click(); await done.waitFor();
      await remixerTab.click();
      if (await done.isVisible() || !(await submit.isVisible()) || await email.inputValue() !== '') {
        ordinaryReselection.push(`${entry}: blank form not restored after confirmation`);
      }
      const data = await page.locator('#accessForm').evaluate(form => new FormData(form).has('referral-key'));
      assert.equal(data, false, `${entry}: must not acquire attribution`);
    }
    assert.equal(posts.length, 0, 'ordinary preview must not POST');
    assert.deepEqual(ordinaryReselection, [], 'ordinary active-tab reselection matches the existing reset behavior');
    console.log('PASS ordinary active Remixers tab clears drafts and reopens a blank form after confirmation, including after closing or switching from an invite');

    for (const [width, height, label] of [[1440, 900, 'desktop'], [320, 568, 'phone-320'], [667, 320, 'landscape']]) {
      await page.setViewportSize({ width, height });
      await page.goto(origin + firstPath);
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await cta.count(), 1);
      const box = await cta.boundingBox();
      assert(box.height >= 44 && box.x >= 0 && box.x + box.width <= width);
      if (label !== 'landscape') assert(box.y + box.height <= height, `CTA above fold at ${label}`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      if (evidence) await page.screenshot({ path: path.join(evidence, `${engine}-${label}.png`), fullPage: true });
    }
    await page.setViewportSize({ width: 320, height: 568 });
    await page.reload();
    await page.addStyleTag({ content: 'html { font-size: 200%; }' });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    await cta.scrollIntoViewIfNeeded();
    assert(await cta.isVisible());
    assert.doesNotMatch(await page.locator('meta[name=viewport]').getAttribute('content'), /maximum-scale|user-scalable/);
    await page.reload();
    // WebKit on macOS may skip links on plain Tab, depending on keyboard preferences.
    await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab');
    if (!(await cta.evaluate(link => link === document.activeElement))) await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab');
    assert.equal(await cta.evaluate(link => link === document.activeElement && link.matches(':focus-visible')), true);
    await page.keyboard.press('Enter');
    await sheet.waitFor();
    assert.equal(new URL(page.url()).pathname + new URL(page.url()).search, firstHref);
    assert.equal(await sheet.evaluate(dialog => dialog.contains(document.activeElement)), true);
    if (evidence) await page.screenshot({ path: path.join(evidence, `${engine}-phone-intake.png`) });
    await page.goBack();
    assert.equal(await cta.isVisible(), true);
    await page.goForward();
    await sheet.waitFor();
    await page.reload();
    await sheet.waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await sheet.isVisible(), false);
    assert.equal(await ordinaryDoor.evaluate(door => door === document.activeElement), true);
    await ordinaryDoor.click();
    await fill(); await submit.click(); await done.waitFor(); lastPost(null);
    console.log('PASS responsive/focus (desktop/320/short landscape, 200% text zoom), keyboard handoff, direct/back/forward/refresh and ordinary reopen');

    alternateSource = true;
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const entry of entries) {
      assert.equal((await page.goto(`${origin}/remix-invite/${entry.slug}/?invite=wrong`)).status(), 200);
      assert.equal(await page.locator('h1').innerText(), entry.track);
      if (entry.cover) {
        assert.equal(await page.locator('meta[property="og:image"]').getAttribute('content'), origin + entry.cover);
        assert.equal(await page.locator('main img').count(), 2);
        await page.waitForFunction(() => [...document.querySelectorAll('main img')].every(img => img.complete && img.naturalWidth > 0));
        const image = await page.locator('.cover img').boundingBox();
        assert(image.width >= 200 && Math.abs(image.width - image.height) < 1);
      }
      await cta.click(); await sheet.waitFor();
      assert.equal(await page.locator('.tab[data-path=remixer]').getAttribute('aria-selected'), 'true');
      assert((await sheet.innerText()).includes(entry.track));
      if (entry.cover) {
        await page.goto(page.url() + '&cycle-key=be-good-matt-suave&referral-key=matt-suave-be-good-invitation&referring-artist=wrong&referring-track=wrong');
        assert.equal(await page.locator('#artistName').inputValue(), '');
        await fill(); status = 503; await submit.click(); await page.locator('#formNote.err').waitFor(); lastPost(entry);
        assert.equal(await done.isVisible(), false);
        assert.equal(await page.locator('#artistName').inputValue(), 'Visitor Alias');
      }
      status = 200; await fill(); await submit.click(); await done.waitFor(); lastPost(entry);
      assert.match(await page.locator('#confirmationSub').innerText(), /we’ll follow up if there’s a next step/i);
    }
    console.log('PASS original plus two isolated fixture cycles, escaped metadata/title, same artist new track, approved-media rendering branch, immutable attribution, error and exact POST');

    alternateSource = false;
    const before = posts.length;
    for (const host of [preview, 'http://localhost:8080', 'http://soundr.app']) {
      await page.goto(host + firstPath);
      await cta.click(); await sheet.waitFor();
      assert.match(await page.locator('#formNote').innerText(), /Nothing is sent or saved/);
      await fill(); await submit.click(); await done.waitFor();
      assert.match(await done.innerText(), /Nothing was sent or saved/);
      assert.equal(posts.length, before);
    }
    assert.deepEqual(errors, []);
    console.log('PASS preview host, localhost and insecure prod hostname stay no-send; no page errors');
  } finally { await context.close(); }
}

(async () => {
  const browser = await ({ chromium, webkit })[engine].launch();
  try { await test(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
