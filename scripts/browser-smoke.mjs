import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';

const targets = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const target = targets.find((item) => item.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => { ws.onopen = resolve; });
let id = 0;
const pending = new Map();
const browserErrors = [];
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    if (message.error) reject(new Error(JSON.stringify(message.error)));
    else resolve(message.result);
    pending.delete(message.id);
  }
  if (message.method === 'Runtime.exceptionThrown') {
    browserErrors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  }
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    browserErrors.push(message.params.args.map((arg) => arg.value || arg.description).join(' '));
  }
};
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const requestId = ++id;
    pending.set(requestId, { resolve, reject });
    ws.send(JSON.stringify({ id: requestId, method, params }));
  });
}
await send('Runtime.enable');
await send('Page.enable');

async function evaluate(fn, ...args) {
  const result = await send('Runtime.evaluate', {
    expression: `(${fn.toString()})(...${JSON.stringify(args)})`,
    returnByValue: true,
    awaitPromise: true,
    userGesture: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  }
  return result.result?.value;
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(fn, args = [], timeout = 15000) {
  const started = Date.now();
  let last;
  while (Date.now() - started < timeout) {
    last = await evaluate(fn, ...args);
    if (last) return last;
    await sleep(200);
  }
  throw new Error(`waitFor timed out: ${fn.toString().slice(0, 180)}; last=${JSON.stringify(last)}`);
}
async function viewport(width, height) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  await sleep(250);
}
async function navigate(url) {
  await send('Page.navigate', { url });
  await waitFor(() => document.readyState === 'complete');
  await sleep(500);
}
async function reload() {
  await send('Page.reload', { ignoreCache: true });
  await waitFor(() => document.readyState === 'complete');
  await sleep(700);
}
const click = (selector, text) => waitFor((selector, text) => {
  const elements = [...document.querySelectorAll(selector)];
  const element = !text ? elements[0] : elements.find((item) => item.textContent.includes(text));
  if (!(element instanceof HTMLElement)) return false;
  element.click();
  return true;
}, [selector, text]);
const setInput = (selector, value) => evaluate((selector, value) => {
  const input = document.querySelector(selector);
  if (!(input instanceof HTMLInputElement)) throw new Error(`Input not found: ${selector}`);
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}, selector, value);
const storage = (key, session = false) => evaluate((key, session) => (session ? sessionStorage : localStorage).getItem(key), key, session);
const parsedStorage = async (key, session = false) => JSON.parse(await storage(key, session) || 'null');
async function openAuth() {
  if (!await evaluate(() => Boolean(document.querySelector('.auth-modal')))) {
    await click('.header-user');
    if (await evaluate(() => Boolean(document.querySelector('.login-menu-item')))) {
      await click('.user-popover button', '登录 / 注册');
    }
  }
  await waitFor(() => Boolean(document.querySelector('.auth-modal')));
}
async function go(view) {
  await evaluate((view) => { window.location.hash = `/${view}`; }, view);
  await sleep(450);
}
async function signOut() {
  await click('.header-user');
  await click('.user-popover button', '退出登录');
  await waitFor(() => !document.querySelector('.header-pro-icon') && !document.querySelector('.user-popover'));
}
async function screenshot(name) {
  const result = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  writeFileSync(name, Buffer.from(result.data, 'base64'));
}

const stamp = Date.now();
const email = `browser${stamp}@example.com`;
const password = 'browser123';
const nickname = `浏览器${String(stamp).slice(-5)}`;
const updatedNickname = `${nickname}云`;
const base = process.env.WEB_BASE || 'http://127.0.0.1:5173/';

await viewport(1280, 800);
await navigate(base);
await evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await reload();
await evaluate(() => localStorage.setItem('liuguang:following', '["一口日常"]'));
await reload();
await waitFor(() => Boolean(document.querySelector('.featured-card')));
assert.equal(await evaluate(() => document.querySelectorAll('.video-card').length), 7);
const dimensions = await evaluate(() => {
  const player = document.querySelector('.video-player-hero').getBoundingClientRect();
  const video = document.querySelector('.video-player-hero video').getBoundingClientRect();
  const trending = document.querySelector('.trending-card').getBoundingClientRect();
  return { playerWidth: player.width, videoWidth: video.width, trendingWidth: trending.width, overflow: document.documentElement.scrollWidth - innerWidth };
});
assert.ok(Math.abs(dimensions.playerWidth - dimensions.videoWidth) < 2, JSON.stringify(dimensions));
assert.ok(dimensions.overflow <= 0, JSON.stringify(dimensions));
console.log('PASS desktop featured fill and overflow', dimensions);

// Edit the guest profile and create local interactions before registration.
await go('profile');
await waitFor(() => Boolean(document.querySelector('.profile-page')) && Boolean(document.querySelector('.edit-profile-button')));
await click('.edit-profile-button');
await setInput('.profile-edit-panel input', '游客昵称');
await setInput('.profile-edit-panel label:nth-child(2) input', '游客签名');
await click('.profile-edit-actions button[type="submit"]');
await waitFor(() => document.querySelector('.profile-identity h1')?.textContent.includes('游客昵称'));
await go('home');
await waitFor(() => Boolean(document.querySelector('.featured-actions')));
await evaluate(() => document.querySelector('.featured-actions button:first-child').click());
await evaluate(() => document.querySelector('.featured-actions button:nth-child(2)').click());
await evaluate(() => document.querySelector('.featured-author .follow-button').click());
await sleep(250);
assert.deepEqual((await parsedStorage('liuguang:liked')), ['nature']);
assert.deepEqual((await parsedStorage('liuguang:favorites')), ['nature']);
assert.ok((await parsedStorage('liuguang:following')).includes('山野来信'));
console.log('PASS guest like/favorite/follow and profile');

await click('.featured-watch');
await waitFor(() => Boolean(document.querySelector('.watch-modal video')));
await sleep(1000);
await evaluate(async () => {
  const video = document.querySelector('.watch-modal video');
  await new Promise((resolve) => {
    if (video.readyState >= 1) resolve();
    else video.addEventListener('loadedmetadata', resolve, { once: true });
  });
  video.currentTime = 8;
  await video.play().catch(() => {});
  video.pause();
  video.dispatchEvent(new Event('pause', { bubbles: true }));
});
await waitFor(async () => {
  const history = JSON.parse(localStorage.getItem('liuguang:history') || '[]');
  return history.find((entry) => entry.videoId === 'nature')?.progress >= 7;
});
await click('button[aria-label="关闭视频详情"]');
await waitFor(() => !document.querySelector('.watch-modal'));
console.log('PASS watch history progress saved');

await openAuth();
await click('.auth-tabs button', '注册');
await setInput('.auth-form input[autocomplete="nickname"], .auth-form input[maxlength="24"]', nickname);
const emailInput = '.auth-form input[type="email"]';
const passwordInput = '.auth-form input[autocomplete="new-password"]';
await setInput(emailInput, email);
await setInput(passwordInput, password);
await evaluate(() => document.querySelector('.auth-terms-check input').click());
await click('.auth-submit');
await waitFor(() => !document.querySelector('.auth-modal') && Boolean(document.querySelector('.header-pro-icon')), [], 25000);
await waitFor(async () => {
  const token = localStorage.getItem('liuguang:access-token');
  const response = await fetch('/v1/library', { headers: { authorization: `Bearer ${token}` } });
  if (!response.ok) return false;
  const library = await response.json();
  return library.likedIds.includes('nature') && library.history.some((entry) => entry.progress >= 7);
}, [], 20000);
assert.equal(await storage('liuguang:guest-library-backup', true) !== null, true);
console.log('PASS register + guest library merge + cloud push');

await go('profile');
await waitFor((name) => document.querySelector('.profile-identity h1')?.textContent.includes(name), [nickname]);
await waitFor(() => Boolean(document.querySelector('.cloud-sync-status.synced')));
await click('.edit-profile-button');
const nameInputs = '.profile-edit-panel input';
await setInput(nameInputs, updatedNickname);
await click('.profile-edit-actions button[type="submit"]');
await waitFor((name) => document.querySelector('.profile-identity h1')?.textContent.includes(name), [updatedNickname]);
await waitFor(async (name) => {
  const token = localStorage.getItem('liuguang:access-token');
  const response = await fetch('/v1/users/me', { headers: { authorization: `Bearer ${token}` } });
  const user = await response.json();
  return user.nickname === name && user.bio === '游客签名';
}, [updatedNickname]);
await click('.profile-account-plan .text-button');
await waitFor(() => Boolean(document.querySelector('.membership-modal')));
assert.ok(await evaluate(() => document.querySelector('.membership-hero').classList.contains('is-pro')));
assert.match(await evaluate(() => document.querySelector('.membership-modal').textContent), /支付尚未接入/);
await click('.membership-footer button', '完成');
console.log('PASS cloud profile + membership status');

// A restored session must show cloud data and resume the saved position.
await navigate(`${base}#/profile`);
await waitFor((name) => document.querySelector('.profile-identity h1')?.textContent.includes(name), [updatedNickname]);
await sleep(1600);
assert.equal(await evaluate(() => document.querySelectorAll('.profile-page .video-card').length), 1);
await go('home');
await waitFor(() => document.querySelector('.featured-actions button:first-child')?.getAttribute('aria-pressed') === 'true');
await click('.featured-watch');
await waitFor(() => Boolean(document.querySelector('.watch-modal video')));
const resumed = await evaluate(async () => {
  const video = document.querySelector('.watch-modal video');
  await new Promise((resolve) => {
    if (video.readyState >= 1) resolve();
    else video.addEventListener('loadedmetadata', resolve, { once: true });
  });
  await new Promise((resolve) => setTimeout(resolve, 350));
  return video.currentTime;
});
assert.ok(resumed > 5, `resume currentTime=${resumed}`);
await click('button[aria-label="关闭视频详情"]');
await waitFor(() => !document.querySelector('.watch-modal'));
console.log('PASS reload cloud restore + progress resume', resumed);

await signOut();
await waitFor(() => document.querySelector('.profile-identity h1') === null);
await go('profile');
await waitFor(() => document.querySelector('.profile-identity h1')?.textContent.includes('游客昵称'));
assert.equal(await evaluate(() => document.querySelectorAll('.profile-page .video-card').length), 1);
console.log('PASS sign-out restores guest profile/library');

// Fresh guest state then a second account: no previous account rows may leak in.
await evaluate(() => {
  localStorage.removeItem('liuguang:liked');
  localStorage.removeItem('liuguang:favorites');
  localStorage.removeItem('liuguang:following');
  localStorage.removeItem('liuguang:history');
  sessionStorage.removeItem('liuguang:guest-library-backup');
  sessionStorage.removeItem('liuguang:guest-profile-backup');
});
await navigate(base);
await reload();
await waitFor(() => Boolean(document.querySelector('.featured-card')));
await openAuth();
await click('.auth-tabs button', '注册');
const secondEmail = `second${stamp}@example.com`;
await setInput(emailInput, secondEmail);
await setInput(passwordInput, password);
await evaluate(() => document.querySelector('.auth-terms-check input').click());
await click('.auth-submit');
await waitFor(() => !document.querySelector('.auth-modal') && Boolean(document.querySelector('.header-pro-icon')), [], 25000);
await sleep(1800);
const secondLibrary = await evaluate(async () => {
  const token = localStorage.getItem('liuguang:access-token');
  const response = await fetch('/v1/library', { headers: { authorization: `Bearer ${token}` } });
  return response.json();
});
assert.deepEqual(secondLibrary, { likedIds: [], favoriteIds: [], followingNames: [], history: [] });
console.log('PASS second account starts isolated');

await viewport(390, 844);
await navigate(`${base}#/discover`);
await waitFor(() => document.querySelectorAll('.video-card').length >= 8);
let mobile = await evaluate(() => ({ width: innerWidth, body: document.body.scrollWidth, cards: document.querySelectorAll('.video-card').length }));
assert.equal(mobile.width, 390);
assert.equal(mobile.body, 390, JSON.stringify(mobile));
await openAuth();
const authBox = await evaluate(() => document.querySelector('.auth-modal').getBoundingClientRect().toJSON());
assert.ok(authBox.left >= 0 && authBox.right <= 390 && authBox.height <= 844, JSON.stringify(authBox));
await screenshot('mobile-auth-check.png');
await click('.auth-modal .modal-close');
await go('home');
mobile = await evaluate(() => ({ body: document.body.scrollWidth, width: innerWidth }));
assert.equal(mobile.body, 390);
await screenshot('mobile-home-check.png');
console.log('PASS mobile discover/home/auth dimensions', mobile);

assert.deepEqual(browserErrors, [], `Browser errors: ${browserErrors.join('\n')}`);
console.log(`BROWSER SMOKE PASSED; accounts ${email}, ${secondEmail}`);
ws.close();
