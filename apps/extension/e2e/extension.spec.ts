import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { badge, expect, localStore, openOptions, openPopup, powerLog, syncStore, test } from './fixtures';

test.beforeEach(({ context }) => {
  context.on('dialog', () => {
    throw new Error('A dialog opened');
  });
});

const pill = (page: Page) => page.locator('[data-pill]');
const primary = (page: Page) => page.locator('[data-primary]');

test('the built manifest asks for exactly power, alarms, storage, offscreen and activeTab', async ({
  context,
  extensionId,
}) => {
  const page = await context.newPage();
  const manifest = (await (await page.goto(`chrome-extension://${extensionId}/manifest.json`))?.json()) as Record<
    string,
    unknown
  >;
  expect(manifest.permissions).toEqual(['power', 'alarms', 'storage', 'offscreen', 'activeTab']);
  expect(manifest.optional_host_permissions).toEqual(['https://*/*']);
  expect(manifest.optional_permissions).toBeUndefined();
  expect(manifest.host_permissions ?? []).toEqual([]);
  expect(manifest.content_scripts).toBeUndefined();
  expect(manifest.name).toBe('__MSG_ext_name__');
});

test('popup opens ready: the face, four lengths with 1h picked, and "Keep awake · 1 h"', async ({
  context,
  extensionId,
}) => {
  const page = await openPopup(context, extensionId);
  await expect(pill(page)).toHaveText('Not keeping awake');
  await expect(pill(page)).toHaveAttribute('data-view', 'ready');
  await expect(page.locator('[data-chips] [data-preset]')).toHaveCount(4);
  await expect(page.getByRole('radio')).toHaveCount(4);
  await expect(page.locator('[data-preset="p60"]')).toHaveAttribute('aria-checked', 'true');
  await expect(primary(page)).toHaveText('Keep awake · 1 h');
  await expect(page.locator('[role="timer"]')).toBeVisible();
  await expect(page.getByText('Works in any tab')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open the full app, in a new tab' })).toHaveAttribute(
    'href',
    'https://awaketab.com/?source=ext',
  );
  expect(await badge(page)).toBe('');
});

test('awake: the badge counts the minutes; Pause shows II and releases; Resume and Stop', async ({
  context,
  extensionId,
}) => {
  const page = await openPopup(context, extensionId);
  await page.locator('[data-preset="p30"]').click();
  await expect(page.locator('[data-preset="p30"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('[data-preset="p60"]')).toHaveAttribute('aria-checked', 'false');
  await primary(page).click();
  await expect(pill(page)).toHaveText(/^Awake · (30|29) min$/u);
  await expect(primary(page)).toHaveText('Pause');
  await expect.poll(() => badge(page)).toMatch(/^(30|29)$/u);
  await expect.poll(async () => (await powerLog(page)).at(-1)).toMatchObject({ call: 'request', level: 'display' });
  await primary(page).click();
  await expect(pill(page)).toHaveText(/^Paused · (30|29) min left$/u);
  await expect.poll(() => badge(page)).toBe('II');
  await expect.poll(async () => (await powerLog(page)).at(-1)?.call).toBe('release');
  await expect(primary(page)).toHaveText('Resume');
  await primary(page).click();
  await expect(pill(page)).toHaveAttribute('data-view', 'awake');
  await primary(page).click();
  await page.locator('[data-stop]').click();
  await expect(pill(page)).toHaveText('Not keeping awake');
  await expect.poll(() => badge(page)).toBe('');
});

test('blocked: a refused request says so, shows the red badge and links to the fix', async ({
  context,
  extensionId,
}) => {
  const page = await openPopup(context, extensionId);
  await page.evaluate(() => chrome.storage.session.set({ 'at.test.deny': true }));
  await primary(page).click();
  await expect(pill(page)).toHaveText('Not awake · the browser said no');
  await expect(pill(page)).toHaveAttribute('data-view', 'blocked');
  await expect.poll(() => badge(page)).toBe('!');
  await expect(page.getByRole('link', { name: 'See the fix on awaketab.com, in a new tab' })).toHaveAttribute(
    'href',
    'https://awaketab.com/help?source=ext',
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  // Try again asks once more when the browser allows it.
  await page.evaluate(() => chrome.storage.session.set({ 'at.test.deny': false }));
  await page.locator('[data-again]').click();
  await expect(pill(page)).toHaveAttribute('data-view', 'awake');
});

test('one press on a length starts a running session over', async ({ context, extensionId }) => {
  const page = await openPopup(context, extensionId);
  await primary(page).click();
  await expect(pill(page)).toHaveText(/^Awake · (60|59) min$/u);
  await expect(page.locator('[data-chips]')).toHaveAccessibleName('Start over with');
  await page.locator('[data-preset="p15"]').click();
  await expect(pill(page)).toHaveText(/^Awake · (15|14) min$/u);
  await page.locator('[data-preset="pinf"]').click();
  await expect(pill(page)).toHaveText('Awake · no end');
  await expect.poll(() => badge(page)).toBe('∞');
});

test('the popup fits Chrome’s 600 px frame in every state', async ({ context, extensionId }) => {
  const page = await openPopup(context, extensionId);
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  expect(await height()).toBeLessThanOrEqual(600);
  await primary(page).click();
  await expect(pill(page)).toHaveAttribute('data-view', 'awake');
  expect(await height()).toBeLessThanOrEqual(600);
  await primary(page).click();
  await expect(pill(page)).toHaveAttribute('data-view', 'paused');
  expect(await height()).toBeLessThanOrEqual(600);
});

test('the session survives a forced service-worker restart and the keep-awake is re-issued', async ({
  context,
  extensionId,
}) => {
  const page = await openPopup(context, extensionId);
  await primary(page).click();
  await expect(pill(page)).toHaveAttribute('data-view', 'awake');
  const before = (await localStore(page))['at.v1.session'] as { id: string };
  const requestsBefore = (await powerLog(page)).filter((c) => c.call === 'request').length;
  const cdp = await context.newCDPSession(page);
  await cdp.send('ServiceWorker.enable');
  await cdp.send('ServiceWorker.stopAllWorkers');
  const next = context.waitForEvent('serviceworker', { timeout: 3_000 }).catch(() => null);
  const reopened = await openPopup(context, extensionId);
  await next;
  await expect(pill(reopened)).toHaveAttribute('data-view', 'awake');
  await expect
    .poll(async () => (await powerLog(reopened)).filter((c) => c.call === 'request').length)
    .toBeGreaterThan(requestsBefore);
  const after = (await localStore(reopened))['at.v1.session'] as { id: string; status: string };
  expect(after.id).toBe(before.id);
  expect(after.status).toBe('active');
  await expect.poll(() => badge(reopened)).toMatch(/^(60|59)$/u);
});

test('options: three switches that save and sync, and a wrong address is explained and kept', async ({
  context,
  extensionId,
}) => {
  const page = await openOptions(context, extensionId);
  const badgeSwitch = page.getByRole('switch', { name: /Show time left on the icon/u });
  await expect(badgeSwitch).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('switch', { name: /Start on chosen sites/u })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('switch', { name: /Let go when the tab is hidden/u })).toHaveAttribute(
    'aria-checked',
    'false',
  );
  await badgeSwitch.click();
  await expect(badgeSwitch).toHaveAttribute('aria-checked', 'false');
  await expect.poll(async () => (await localStore(page))['at.v1.ext']).toMatchObject({ badge: false });
  await expect
    .poll(async () => (await syncStore(page))['at.v1.ext'], { timeout: 6_000 })
    .toMatchObject({
      badge: false,
    });
  const field = page.getByRole('textbox', { name: 'Add a site' });
  await field.fill('my recipes');
  await field.press('Enter');
  await expect(page.getByRole('alert')).toHaveText('That is not a web address. Try one like recipes.example.org.');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(field).toHaveValue('my recipes');
});

test('options: a site already on the list is named, and Remove takes it off', async ({ context, extensionId }) => {
  const page = await openOptions(context, extensionId);
  await page.evaluate(() =>
    chrome.storage.local.set({
      'at.v1.ext': { v: 1, autostart: { on: true, sites: [{ host: 'recipes.example.org', durationMin: null }] } },
    }),
  );
  await page.reload();
  await expect(page.locator('[data-sites] li')).toHaveCount(1);
  const field = page.getByRole('textbox', { name: 'Add a site' });
  await field.fill('https://recipes.example.org/bread?step=2');
  await page.locator('[data-add]').click();
  await expect(page.getByRole('alert')).toHaveText('recipes.example.org is already on the list.');
  await page.getByRole('button', { name: 'Remove recipes.example.org' }).click();
  await expect(page.getByRole('status')).toHaveText('recipes.example.org removed');
  await expect(field).toBeFocused();
  await expect(page.locator('[data-sites]')).toHaveCount(0);
});

test('options: the end chime is off until one is chosen, and the tab is named in words', async ({
  context,
  extensionId,
}) => {
  const page = await openOptions(context, extensionId);
  await expect(page).toHaveTitle('AwakeTab extension · Options');
  const chimes = page.locator('[data-chime]');
  await expect(chimes.getByRole('radio', { name: 'Off' })).toHaveAttribute('aria-checked', 'true');
  await chimes.getByRole('radio', { name: 'Bell' }).click();
  await expect(chimes.getByRole('radio', { name: 'Bell' })).toHaveAttribute('aria-checked', 'true');
  await expect
    .poll(async () => (await localStore(page))['at.v1.settings'])
    .toMatchObject({ sound: { id: 'bell' }, defaultPreset: 'p60' });
});

test('popup and options open finished, with nothing fading or sliding in', async ({ context, extensionId }) => {
  for (const file of ['popup.html', 'options.html']) {
    const page = await context.newPage();
    await page.addInitScript(() => {
      const moved: string[] = [];
      Object.defineProperty(window, 'moved', { value: moved });
      const note = (event: Event) => {
        const el = event.target;
        if (el instanceof HTMLElement && !el.closest('[role="timer"]')) moved.push(el.className);
      };
      document.addEventListener('animationstart', note, true);
      document.addEventListener('transitionrun', note, true);
    });
    await page.goto(`chrome-extension://${extensionId}/${file}`);
    await expect(page.locator('[data-root]')).toBeVisible();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => Reflect.get(window, 'moved') as string[])).toEqual([]);
  }
});

for (const theme of ['light', 'dark', 'oled'] as const) {
  test(`axe: popup and options have no violations (${theme})`, async ({ context, extensionId }) => {
    const popup = await openPopup(context, extensionId);
    await popup.emulateMedia({ reducedMotion: 'reduce' });
    await popup.evaluate((value) => {
      document.documentElement.dataset.theme = value;
    }, theme);
    expect((await new AxeBuilder({ page: popup }).analyze()).violations).toEqual([]);
    await primary(popup).click();
    await expect(pill(popup)).toHaveAttribute('data-view', 'awake');
    expect((await new AxeBuilder({ page: popup }).analyze()).violations).toEqual([]);
    await primary(popup).click();
    await expect(pill(popup)).toHaveAttribute('data-view', 'paused');
    expect((await new AxeBuilder({ page: popup }).analyze()).violations).toEqual([]);
    const options = await openOptions(context, extensionId);
    await options.emulateMedia({ reducedMotion: 'reduce' });
    await options.evaluate((value) => {
      document.documentElement.dataset.theme = value;
    }, theme);
    expect((await new AxeBuilder({ page: options }).analyze()).violations).toEqual([]);
  });
}
