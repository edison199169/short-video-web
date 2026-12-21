import assert from 'node:assert/strict';

const base = process.env.API_BASE || 'http://127.0.0.1:3000/v1';
let checks = 0;
async function request(path, { method = 'GET', token, body, expected = 200 } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await response.json().catch(() => null);
  assert.equal(response.status, expected, `${method} ${path}: ${response.status} ${JSON.stringify(payload)}`);
  checks += 1;
  return payload;
}

const stamp = Date.now();
const email = `smoke${stamp}@example.com`;
const password = 'smoke12345';
await request('/health');
const providers = await request('/auth/providers');
assert.equal(providers.devLogin, true);

await request('/auth/register', {
  method: 'POST', body: { email, password, acceptTerms: false }, expected: 401,
});
const session = await request('/auth/register', {
  method: 'POST', body: { email, password, nickname: '接口测试', acceptTerms: true }, expected: 201,
});
assert.equal(session.user.email, email);
assert.equal(session.user.membership.plan, 'PRO');
assert.equal(session.user.membership.active, true);
assert.ok(session.refreshToken.length >= 40);

await request('/users/me', { token: 'invalid', expected: 401 });
const me = await request('/users/me', { token: session.accessToken });
assert.equal(me.nickname, '接口测试');
const updated = await request('/users/me', {
  method: 'PATCH', token: session.accessToken, body: { nickname: '云端昵称', bio: '云端简介' },
});
assert.equal(updated.nickname, '云端昵称');
assert.equal(updated.bio, '云端简介');

const library = {
  likedIds: ['nature', 'food', 'nature', 'unknown-video'],
  favoriteIds: ['travel'],
  followingNames: ['晚风', '阿野', '晚风'],
  history: [
    { videoId: 'nature', watchedAt: stamp, progress: 42 },
    { videoId: 'nature', watchedAt: stamp - 1000, progress: 8 },
    { videoId: 'unknown-video', watchedAt: stamp, progress: 1 },
  ],
};
const saved = await request('/library', { method: 'PUT', token: session.accessToken, body: library });
assert.deepEqual(saved.likedIds.sort(), ['food', 'nature']);
assert.deepEqual(saved.favoriteIds, ['travel']);
assert.deepEqual([...saved.followingNames].sort(), ['晚风', '阿野'].sort());
assert.equal(saved.history.length, 1);
assert.equal(saved.history[0].progress, 42);
const loaded = await request('/library', { token: session.accessToken });
assert.deepEqual(loaded, saved);
const membership = await request('/memberships/me', { token: session.accessToken });
assert.equal(membership.plan, 'PRO');
const plans = await request('/memberships/plans');
assert.equal(plans.find((plan) => plan.id === 'PRO').benefits.length, 5);
assert.ok(plans.every((plan) => plan.purchasable === false));

const refreshed = await request('/auth/refresh', {
  method: 'POST', body: { refreshToken: session.refreshToken },
});
assert.notEqual(refreshed.refreshToken, session.refreshToken);
await request('/auth/refresh', {
  method: 'POST', body: { refreshToken: session.refreshToken }, expected: 401,
});
await request('/users/me', { token: refreshed.accessToken });
await request('/auth/logout', { method: 'POST', body: { refreshToken: refreshed.refreshToken } });
await request('/auth/refresh', {
  method: 'POST', body: { refreshToken: refreshed.refreshToken }, expected: 401,
});

const login = await request('/auth/login', {
  method: 'POST', body: { email, password },
});
assert.equal(login.user.nickname, '云端昵称');
await request('/auth/login', {
  method: 'POST', body: { email, password: 'wrong-password' }, expected: 401,
});
await request('/auth/register', {
  method: 'POST', body: { email, password, acceptTerms: true }, expected: 409,
});

const codeEmail = `code${stamp}@example.com`;
const codeResult = await request('/auth/verification-code', {
  method: 'POST', body: { channel: 'email', email: codeEmail },
});
assert.equal(codeResult.devCode, '123456');
const codeSession = await request('/auth/login/code', {
  method: 'POST', body: { channel: 'email', email: codeEmail, code: codeResult.devCode, acceptTerms: true },
});
assert.equal(codeSession.user.email, codeEmail);
await request('/auth/login/code', {
  method: 'POST', body: { channel: 'email', email: codeEmail, code: codeResult.devCode }, expected: 401,
});

const phone = `139${String(stamp).slice(-8)}`;
const phoneCode = await request('/auth/verification-code', {
  method: 'POST', body: { channel: 'phone', phone },
});
const phoneSession = await request('/auth/login/code', {
  method: 'POST', body: { channel: 'phone', phone, code: phoneCode.devCode, acceptTerms: true },
});
assert.match(phoneSession.user.phone, /^\+86139\d{8}$/);

const wechat = await request('/auth/wechat/dev', { method: 'POST' });
assert.equal(wechat.user.wechatBound, true);
const demo = await request('/auth/login', {
  method: 'POST', body: { email: 'demo@liuguang.local', password: 'liuguang123' },
});
assert.equal(demo.user.membership.trial, true);
assert.ok(new Date(demo.user.membership.expiresAt).getTime() > Date.now());

console.log(`API smoke passed: ${checks} requests; users ${email}, ${codeEmail}, ${phone}, wechat + demo.`);
